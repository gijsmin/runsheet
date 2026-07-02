import { randomUUID } from "node:crypto";
import { hostname } from "node:os";
import type { DbProvider, Repositories } from "@runsheet/database";
import {
  logger as defaultLogger,
  type Logger,
  OBSERVABILITY_ATTRIBUTES,
  standardAttributes,
  withJobSpan,
} from "@runsheet/observability";
import { recomputeOverLimit } from "./recompute";

export type OverLimitReconciliationWorkerContext = {
  db: DbProvider;
  repos: Repositories;
};

export type OverLimitReconciliationWorkerOptions = {
  workerId?: string;
  batchSize?: number;
  pollIntervalMs?: number;
  logger?: Logger;
};

export type OverLimitReconciliationRunResult = {
  workerId: string;
  scanned: number;
  recomputed: number;
  failed: number;
  durationMs: number;
};

export type OverLimitReconciliationWorker = {
  readonly workerId: string;
  start(): void;
  stop(): Promise<void>;
};

export const DEFAULT_OVER_LIMIT_RECONCILIATION_BATCH_SIZE = 100;
export const DEFAULT_OVER_LIMIT_RECONCILIATION_POLL_INTERVAL_MS = 3_600_000;

export const runOverLimitReconciliationOnce = async (
  ctx: OverLimitReconciliationWorkerContext,
  options: OverLimitReconciliationWorkerOptions = {},
): Promise<OverLimitReconciliationRunResult> => {
  return withJobSpan(
    "worker.over_limit_reconciliation.tick",
    standardAttributes({
      [OBSERVABILITY_ATTRIBUTES.topic]: "billing.over_limit_reconciliation",
    }),
    async () => runOverLimitReconciliationOnceInner(ctx, options),
  );
};

const runOverLimitReconciliationOnceInner = async (
  ctx: OverLimitReconciliationWorkerContext,
  options: OverLimitReconciliationWorkerOptions,
): Promise<OverLimitReconciliationRunResult> => {
  const start = Date.now();
  const workerId = options.workerId ?? buildWorkerId();
  const batchSize =
    options.batchSize ?? DEFAULT_OVER_LIMIT_RECONCILIATION_BATCH_SIZE;
  const log = options.logger ?? defaultLogger;

  let afterId: string | undefined;
  let scanned = 0;
  let recomputed = 0;
  let failed = 0;

  while (true) {
    const cursorArgs =
      afterId === undefined
        ? { limit: batchSize }
        : { afterId, limit: batchSize };
    const workspaceIds =
      await ctx.repos.workspaces.listActiveIdsForBillingReconciliation(
        cursorArgs,
      );
    // Keyset pagination: repo returns ids in stable order; an empty page ends the scan.
    if (workspaceIds.length === 0) break;

    for (const workspaceId of workspaceIds) {
      scanned += 1;
      try {
        await ctx.db.transaction(async ({ repos }) => {
          await recomputeOverLimit(repos, workspaceId);
        });
        recomputed += 1;
      } catch (err) {
        failed += 1;
        log.error({
          err,
          worker_id: workerId,
          workspace_id: workspaceId,
          msg: "billing.over_limit_reconciliation.workspace_failed",
        });
      }
    }

    afterId = workspaceIds.at(-1);
  }

  const durationMs = Date.now() - start;
  log[failed > 0 ? "warn" : "info"]({
    worker_id: workerId,
    scanned,
    recomputed,
    failed,
    duration_ms: durationMs,
    msg: "billing.over_limit_reconciliation.complete",
  });

  return { workerId, scanned, recomputed, failed, durationMs };
};

export const createOverLimitReconciliationWorker = (
  ctx: OverLimitReconciliationWorkerContext,
  options: OverLimitReconciliationWorkerOptions = {},
): OverLimitReconciliationWorker => {
  const workerId = options.workerId ?? buildWorkerId();
  const pollIntervalMs =
    options.pollIntervalMs ??
    DEFAULT_OVER_LIMIT_RECONCILIATION_POLL_INTERVAL_MS;
  const log = options.logger ?? defaultLogger;
  let timer: ReturnType<typeof setInterval> | null = null;
  let stopping = false;
  let inFlight = 0;
  let resolveStopped: (() => void) | null = null;

  const runTick = async (): Promise<void> => {
    if (stopping) return;
    if (inFlight > 0) {
      log.debug({
        worker_id: workerId,
        reason: "tick_in_flight",
        msg: "billing.over_limit_reconciliation.tick_skipped",
      });
      return;
    }

    inFlight += 1;
    try {
      await runOverLimitReconciliationOnce(ctx, {
        ...options,
        logger: log,
        workerId,
      });
    } catch (err) {
      log.error({
        err,
        worker_id: workerId,
        msg: "billing.over_limit_reconciliation.tick_failed",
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
        worker_id: workerId,
        poll_interval_ms: pollIntervalMs,
        batch_size:
          options.batchSize ?? DEFAULT_OVER_LIMIT_RECONCILIATION_BATCH_SIZE,
        msg: "billing.over_limit_reconciliation.worker_started",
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
            worker_id: workerId,
            msg: "billing.over_limit_reconciliation.worker_stopped",
          });
          resolve();
          return;
        }
        resolveStopped = () => {
          log.info({
            worker_id: workerId,
            msg: "billing.over_limit_reconciliation.worker_stopped",
          });
          resolve();
        };
      });
    },
  };
};

const buildWorkerId = (): string =>
  `${hostname()}-${process.pid}-${randomUUID()}`;
