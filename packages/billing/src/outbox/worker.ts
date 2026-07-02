import { randomUUID } from "node:crypto";
import { hostname } from "node:os";
import {
  logger as defaultLogger,
  OBSERVABILITY_ATTRIBUTES,
  standardAttributes,
  withJobSpan,
} from "@runsheet/observability";
import { processOutboxRow } from "./process-row";
import { reclaimStaleProcessingRows } from "./reclaim-stale-processing-rows";
import {
  type BillingActionOutboxRunResult,
  type BillingActionOutboxWorker,
  type BillingActionOutboxWorkerContext,
  type BillingActionOutboxWorkerOptions,
  DEFAULT_BATCH_SIZE,
  DEFAULT_LEASE_SECONDS,
  DEFAULT_MAX_ATTEMPTS,
  DEFAULT_POLL_INTERVAL_MS,
} from "./shared";

export type {
  BillingActionOutboxRunResult,
  BillingActionOutboxWorker,
  BillingActionOutboxWorkerContext,
  BillingActionOutboxWorkerOptions,
} from "./shared";

/** Runs one billing action outbox drain pass. */
export const runOutboxOnce = async (
  ctx: BillingActionOutboxWorkerContext,
  options: BillingActionOutboxWorkerOptions = {},
): Promise<BillingActionOutboxRunResult> => {
  return withJobSpan(
    "worker.billing_outbox.tick",
    standardAttributes({
      [OBSERVABILITY_ATTRIBUTES.outboxType]: "billing",
    }),
    async () => runOutboxOnceInner(ctx, options),
  );
};

const runOutboxOnceInner = async (
  ctx: BillingActionOutboxWorkerContext,
  options: BillingActionOutboxWorkerOptions,
): Promise<BillingActionOutboxRunResult> => {
  const start = Date.now();
  const workerId = options.workerId ?? buildWorkerId();
  const log = options.logger ?? defaultLogger;
  const now = options.now?.() ?? new Date(start);
  const batchSize = options.batchSize ?? DEFAULT_BATCH_SIZE;
  const leaseSeconds = options.leaseSeconds ?? DEFAULT_LEASE_SECONDS;
  const maxAttempts = options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;

  const reclaimed = await reclaimStaleProcessingRows(ctx, {
    batchSize,
    leaseSeconds,
    log,
    maxAttempts,
    now,
  });

  const claimed = await ctx.db.transaction(async ({ repos }) =>
    repos.billingActionOutbox.claimDue(workerId, batchSize, now),
  );

  const results = await Promise.all(
    claimed.map((row) =>
      processOutboxRow(ctx, row, {
        log,
        maxAttempts,
        now,
      }),
    ),
  );

  const processed = results.filter((result) => result === "processed").length;
  const failed = results.filter((result) => result === "failed").length;
  const exhausted = results.filter((result) => result === "exhausted").length;
  const durationMs = Date.now() - start;

  const hasWork =
    claimed.length > 0 ||
    processed > 0 ||
    failed > 0 ||
    exhausted > 0 ||
    reclaimed > 0;
  const payload = {
    msg: "billing.outbox.tick",
    worker_id: workerId,
    claimed: claimed.length,
    processed,
    failed,
    exhausted,
    reclaimed,
    duration_ms: durationMs,
  };
  if (hasWork) {
    log.info(payload);
  } else {
    log.debug(payload);
  }

  return {
    workerId,
    claimed: claimed.length,
    processed,
    failed,
    exhausted,
    reclaimed,
    durationMs,
  };
};

/** Creates an in-process billing outbox polling worker. */
export const createBillingActionOutboxWorker = (
  ctx: BillingActionOutboxWorkerContext,
  options: BillingActionOutboxWorkerOptions = {},
): BillingActionOutboxWorker => {
  const workerId = options.workerId ?? buildWorkerId();
  const pollIntervalMs = options.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS;
  const log = options.logger ?? defaultLogger;
  let timer: ReturnType<typeof setInterval> | null = null;
  let stopping = false;
  let inFlight = 0;
  let resolveStopped: (() => void) | null = null;

  const runTick = async (): Promise<void> => {
    if (stopping) return;
    if (inFlight > 0) {
      log.debug({
        msg: "billing.outbox.tick_skipped",
        worker_id: workerId,
        reason: "tick_in_flight",
      });
      return;
    }

    inFlight += 1;
    try {
      await runOutboxOnce(ctx, { ...options, logger: log, workerId });
    } catch (err) {
      log.error({
        err,
        msg: "billing.outbox.tick_failed",
        worker_id: workerId,
      });
    } finally {
      inFlight -= 1;
      if (stopping && inFlight === 0) resolveStopped?.();
    }
  };

  return {
    workerId,
    start() {
      if (timer) return;
      timer = setInterval(() => {
        void runTick();
      }, pollIntervalMs);
      void runTick();
      log.info({
        msg: "billing.outbox.worker_started",
        worker_id: workerId,
        poll_interval_ms: pollIntervalMs,
        batch_size: options.batchSize ?? DEFAULT_BATCH_SIZE,
      });
    },
    stop() {
      return new Promise<void>((resolve) => {
        stopping = true;
        if (timer) {
          clearInterval(timer);
          timer = null;
        }
        if (inFlight === 0) {
          log.info({
            msg: "billing.outbox.worker_stopped",
            worker_id: workerId,
          });
          resolve();
          return;
        }
        resolveStopped = () => {
          log.info({
            msg: "billing.outbox.worker_stopped",
            worker_id: workerId,
          });
          resolve();
        };
      });
    },
  };
};

const buildWorkerId = (): string =>
  `${hostname()}-${process.pid}-${randomUUID()}`;
