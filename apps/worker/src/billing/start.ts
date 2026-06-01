import {
  createOverLimitReconciliationWorker,
  type OverLimitReconciliationWorker,
} from "@runsheet/billing/over-limit";
import type { DbProvider, Repositories } from "@runsheet/database";
import { logger } from "@runsheet/observability";

export type WorkerOverLimitReconciliationConfig = {
  pollIntervalMs: number;
  batchSize: number;
};

/**
 * Over-limit reconciliation is a scheduled entitlement recompute with no event
 * source — it is NOT part of the event-driven outbox surface, so it keeps its
 * loop. The billing action outbox poller (`startBillingOutboxWorker`) was
 * removed; billing action rows are processed only via the
 * `billing.action.requested.v1` push handler. The package-level
 * `createBillingActionOutboxWorker` remains in `@runsheet/billing/outbox` for
 * tests / manual tooling.
 */
export const startOverLimitReconciliationWorker = (args: {
  db: DbProvider;
  repos: Repositories;
  config: WorkerOverLimitReconciliationConfig;
}): OverLimitReconciliationWorker => {
  const worker = createOverLimitReconciliationWorker(
    { db: args.db, repos: args.repos },
    {
      pollIntervalMs: args.config.pollIntervalMs,
      batchSize: args.config.batchSize,
      logger,
    },
  );
  worker.start();
  return worker;
};
