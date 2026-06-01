import { randomUUID } from "node:crypto";
import { hostname } from "node:os";
import type { DbProvider, Repositories } from "@runsheet/database";
import type { Logger } from "@runsheet/observability";
import type { MailProvider } from "../provider";
import type { EmailWorkerConfig } from "./config";
import { type ProcessOutcome, sendClaimedEmailRow } from "./tick";

export type ProcessEmailOutboxRowByIdDeps = {
  db: DbProvider;
  repos: Repositories;
  provider: MailProvider;
  config: EmailWorkerConfig;
  logger: Logger;
  outboxId: string;
  workerId?: string;
  now?: Date;
};

export type ProcessEmailOutboxRowByIdResult = {
  outcome: ProcessOutcome | "skipped";
};

/**
 * Processes a single email outbox row by id — the worker side of the
 * `email.send.requested.v1` trigger. Claims the row (`FOR UPDATE SKIP LOCKED`)
 * and, when claimable, sends + settles it via the shared `sendClaimedEmailRow`.
 * Returns `{ outcome: "skipped" }` when the row is already sent, missing, or
 * not due. A fresh `processing` lock throws so Pub/Sub keeps redelivering until
 * the lease can be reclaimed.
 *
 * Does NOT catch send/DB errors: an unexpected failure before the row is settled
 * propagates so the trigger handler can surface it. The row stays `processing`
 * until a later redelivery reclaims the expired lease by id.
 */
export const processEmailOutboxRowById = async (
  deps: ProcessEmailOutboxRowByIdDeps,
): Promise<ProcessEmailOutboxRowByIdResult> => {
  const now = deps.now ?? new Date();
  const workerId =
    deps.workerId ?? `${hostname()}-${process.pid}-${randomUUID()}`;
  const staleProcessingCutoff = new Date(
    now.getTime() - deps.config.workerLeaseSeconds * 1000,
  );

  const claimed = await deps.db.transaction(async ({ repos }) =>
    repos.emailOutbox.claimById(workerId, deps.outboxId, now, {
      staleProcessingCutoff,
    }),
  );

  if (!claimed) {
    const existing = await deps.repos.emailOutbox.findById(deps.outboxId);
    if (existing?.status === "processing") {
      deps.logger.debug({
        msg: "email_trigger_locked",
        outboxId: deps.outboxId,
        workerId,
        lockedBy: existing.lockedBy,
        lockedAt: existing.lockedAt,
        staleProcessingCutoff,
      });
      throw new Error("Email outbox row is still locked");
    }
    deps.logger.debug({
      msg: "email_trigger_skipped",
      outboxId: deps.outboxId,
      workerId,
      reason: "not_claimable",
    });
    return { outcome: "skipped" };
  }

  const outcome = await sendClaimedEmailRow(
    {
      db: deps.db,
      repos: deps.repos,
      provider: deps.provider,
      config: deps.config,
      logger: deps.logger,
      workerId,
    },
    claimed,
    now,
  );
  return { outcome };
};
