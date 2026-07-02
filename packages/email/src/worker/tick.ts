import type { DbProvider, EmailOutbox, Repositories } from "@runsheet/database";
import {
  type Logger,
  OBSERVABILITY_ATTRIBUTES,
  standardAttributes,
  withJobSpan,
} from "@runsheet/observability";
import { decryptOutboxBody } from "../outbox/body-encryption";
import { markFailed, markSent, scheduleRetry } from "../outbox/settle";
import type { MailProvider } from "../provider";
import { computeNextAttemptAt } from "./backoff";
import type { EmailWorkerConfig } from "./config";
import { runRetentionSweep } from "./retention";

export type TickDeps = {
  db: DbProvider;
  repos: Repositories;
  provider: MailProvider;
  config: EmailWorkerConfig;
  logger: Logger;
  workerId: string;
  /** Counter used to fire retention every Nth tick. */
  tickCount?: { value: number };
};

export type TickResult = {
  workerId: string;
  claimed: number;
  sent: number;
  retried: number;
  failed: number;
  reclaimed: number;
  retention?: { purgedBodies: number; cancelledStaleQueued: number };
  durationMs: number;
};

const RETENTION_INTERVAL_TICKS = 60;

/**
 * One unit of worker work: reclaim stale locks, claim due rows, send them in
 * parallel up to `workerConcurrency`, settle each, and run retention every
 * Nth tick. Safe to call concurrently across workers — `SKIP LOCKED` prevents
 * double-claim.
 */
export const tickOnce = async (deps: TickDeps): Promise<TickResult> => {
  return withJobSpan(
    "worker.email_outbox.tick",
    standardAttributes({
      [OBSERVABILITY_ATTRIBUTES.outboxType]: "email",
    }),
    async () => runTickOnce(deps),
  );
};

const runTickOnce = async (deps: TickDeps): Promise<TickResult> => {
  const start = Date.now();
  const now = new Date(start);
  const leaseCutoff = new Date(
    now.getTime() - deps.config.workerLeaseSeconds * 1000,
  );

  const reclaimed = await deps.repos.emailOutbox.reclaimStaleLocks(leaseCutoff);

  const claimed = await deps.db.transaction(async ({ repos: txRepos }) =>
    txRepos.emailOutbox.claimDue(
      deps.workerId,
      deps.config.workerConcurrency,
      now,
    ),
  );

  const settled = await Promise.allSettled(
    claimed.map((row) => sendClaimedEmailRow(deps, row, now)),
  );

  let sent = 0;
  let retried = 0;
  let failed = 0;
  for (const result of settled) {
    if (result.status === "fulfilled") {
      switch (result.value) {
        case "sent":
          sent += 1;
          break;
        case "retried":
          retried += 1;
          break;
        case "failed":
          failed += 1;
          break;
      }
    } else {
      failed += 1;
    }
  }

  if (deps.tickCount) deps.tickCount.value += 1;
  const retention =
    deps.tickCount && deps.tickCount.value % RETENTION_INTERVAL_TICKS === 0
      ? await runRetentionSweep(deps.repos, deps.config, now)
      : undefined;

  const durationMs = Date.now() - start;
  const hasWork =
    claimed.length > 0 ||
    sent > 0 ||
    retried > 0 ||
    failed > 0 ||
    reclaimed > 0 ||
    retention !== undefined;
  const payload = {
    msg: "email_worker_tick",
    workerId: deps.workerId,
    claimed: claimed.length,
    sent,
    retried,
    failed,
    reclaimed,
    retention,
    durationMs,
  };
  if (hasWork) {
    deps.logger.info(payload);
  } else {
    deps.logger.debug(payload);
  }
  return {
    workerId: deps.workerId,
    claimed: claimed.length,
    sent,
    retried,
    failed,
    reclaimed,
    ...(retention ? { retention } : {}),
    durationMs,
  };
};

export type ProcessOutcome = "sent" | "retried" | "failed";

/**
 * Sends one already-claimed (`processing`, lease-held) outbox row through the
 * provider and settles it (`markSent` / `scheduleRetry` / `markFailed`). Shared
 * by the package poller (`tickOnce`, for manual tooling/tests) and the
 * `email.send.requested.v1` trigger. Throws only on an unexpected provider/DB
 * error before the row is settled — callers must NOT swallow that (the row stays
 * `processing` until a later trigger redelivery can reclaim the expired lease).
 */
export const sendClaimedEmailRow = async (
  deps: TickDeps,
  row: EmailOutbox,
  now: Date,
): Promise<ProcessOutcome> => {
  const attemptStart = Date.now();
  const attemptNumber = row.attempts + 1;
  const warnIfLeaseLost = (held: boolean): void => {
    if (!held) {
      deps.logger.warn({
        msg: "email_lease_lost",
        outboxId: row.id,
        workerId: deps.workerId,
      });
    }
  };
  // Null (not falsy) checks: a purged body sets these columns to NULL, while a
  // legitimately empty string is a valid body and must not trip BODY_PURGED.
  if (row.subject === null || row.html === null || row.text === null) {
    warnIfLeaseLost(
      await markFailed(deps.repos, {
        id: row.id,
        workerId: deps.workerId,
        config: deps.config,
        errorCode: "BODY_PURGED",
        errorMessageRedacted: "Row body was purged before send",
        now,
      }),
    );
    return "failed";
  }
  const result = await deps.provider.send({
    outboxId: row.id,
    from: row.fromAddress,
    to: row.recipientEmail,
    replyTo: row.replyTo ?? undefined,
    subject: row.subject,
    html: decryptOutboxBody(row.html, deps.config.outboxBodyEncryptionKey),
    text: decryptOutboxBody(row.text, deps.config.outboxBodyEncryptionKey),
  });
  const durationMs = Date.now() - attemptStart;
  if (result.ok) {
    warnIfLeaseLost(
      await markSent(deps.repos, {
        id: row.id,
        workerId: deps.workerId,
        templateKey: row.templateKey,
        provider: deps.provider.kind,
        providerMessageId: result.messageId,
        now,
      }),
    );
    deps.logger.info({
      msg: "email_attempt",
      outboxId: row.id,
      templateKey: row.templateKey,
      templateVersion: row.templateVersion,
      recipientHash: row.recipientHash,
      attempt: attemptNumber,
      provider: deps.provider.kind,
      durationMs,
      ok: true,
    });
    return "sent";
  }
  deps.logger.warn({
    msg: "email_attempt",
    outboxId: row.id,
    templateKey: row.templateKey,
    templateVersion: row.templateVersion,
    recipientHash: row.recipientHash,
    attempt: attemptNumber,
    provider: deps.provider.kind,
    durationMs,
    ok: false,
    errorCode: result.error.code,
    providerStatus: result.error.providerStatus,
  });
  if (result.error.transient && attemptNumber < row.maxAttempts) {
    warnIfLeaseLost(
      await scheduleRetry(deps.repos, {
        id: row.id,
        workerId: deps.workerId,
        attempts: attemptNumber,
        nextAttemptAt: computeNextAttemptAt(attemptNumber, deps.config, now),
        errorCode: result.error.code,
        errorMessageRedacted: result.error.redactedMessage,
      }),
    );
    return "retried";
  }
  warnIfLeaseLost(
    await markFailed(deps.repos, {
      id: row.id,
      workerId: deps.workerId,
      config: deps.config,
      errorCode: result.error.code,
      errorMessageRedacted: result.error.redactedMessage,
      now,
    }),
  );
  return "failed";
};
