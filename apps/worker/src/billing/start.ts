import {
  type BillingActionOutboxWorker,
  createBillingActionOutboxWorker,
} from "@runsheet/billing/outbox";
import {
  createOverLimitReconciliationWorker,
  type OverLimitReconciliationWorker,
} from "@runsheet/billing/over-limit";
import type { BillingStripeClient } from "@runsheet/billing/stripe-client";
import type { DbProvider, Repositories } from "@runsheet/database";
import { logger } from "@runsheet/observability";

export type WorkerOverLimitReconciliationConfig = {
  pollIntervalMs: number;
  batchSize: number;
};

/**
 * Over-limit reconciliation is a scheduled entitlement recompute with no event
 * source, so it keeps its own loop independent of the outbox surface.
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

/**
 * Starts the billing action outbox durability backstop: the in-process poller,
 * run at a coarse `pollIntervalMs` so it reconciles `billing_action_outbox`
 * rows a swallowed publish stranded without competing with the stream
 * consumer. Dispatch carries the row-id Stripe idempotency key and settles under
 * a lease guard, so a backstop pass cannot duplicate a destructive Stripe call
 * the stream consumer already made.
 */
export const startBillingOutboxBackstopWorker = (args: {
  db: DbProvider;
  repos: Repositories;
  billingStripe: BillingStripeClient;
  pollIntervalMs: number;
  leaseSeconds: number;
  maxAttempts: number;
}): BillingActionOutboxWorker => {
  const worker = createBillingActionOutboxWorker(
    { db: args.db, repos: args.repos, billingStripe: args.billingStripe },
    {
      pollIntervalMs: args.pollIntervalMs,
      leaseSeconds: args.leaseSeconds,
      maxAttempts: args.maxAttempts,
      logger,
    },
  );
  worker.start();
  return worker;
};
