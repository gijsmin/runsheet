import type { OverLimitReconciliationWorker } from "@runsheet/billing/over-limit";
import { createBillingStripeClient } from "@runsheet/billing/stripe-client";
import { createDbProvider } from "@runsheet/database";
import { logger } from "@runsheet/observability";
import { startOverLimitReconciliationWorker } from "./billing/start";
import { env } from "./config";
import { createWorkerMailProvider } from "./email/start";
import { createPubSubHandlers } from "./handlers";
import { type HealthServer, startHealthServer } from "./health";
import { type PubSubPushServer, startPubSubPushServer } from "./pubsub/server";
import { installSignalHandlers } from "./shutdown";

export type WorkerServerOptions = {
  shutdownObservability?: () => Promise<void>;
};

/** Starts the worker's health, Pub/Sub push, and over-limit runtimes. */
export const start = async (
  options: WorkerServerOptions = {},
): Promise<void> => {
  const databaseUrl = env.DATABASE_URL;
  if (!databaseUrl) {
    logger.error({ msg: "Worker requires DATABASE_URL; exiting" });
    await options.shutdownObservability?.();
    process.exit(1);
  }

  // Event-driven only: email/billing outbox rows are processed when the Pub/Sub
  // push consumer delivers `email.send.requested.v1` / `billing.action.requested.v1`.
  // There is NO poller fallback, so a worker without the push consumer enabled
  // processes no outbox rows — and a post-commit publish failure leaves a
  // committed row that needs manual recovery. See docs/pubsub-migration.md.
  if (env.isProduction && !env.pubsubPush.enabled) {
    logger.warn({
      msg: "Pub/Sub push consumer is disabled in production; the worker will NOT process any email/billing outbox rows (there is no poller fallback)",
    });
  }

  const db = createDbProvider(databaseUrl, env.databasePool);
  const repos = db.getRepos();

  let overLimitReconciliationWorker: OverLimitReconciliationWorker | null =
    null;
  let healthServer: HealthServer | null = null;
  let pubsubPushServer: PubSubPushServer | null = null;

  // Install handlers before starting anything so a SIGTERM mid-startup tears
  // down whatever is already running. Hooks read the mutable refs lazily.
  const controller = installSignalHandlers(() => ({
    stopPubSubPushServer: () => pubsubPushServer?.stop(),
    stopOverLimitReconciliationWorker: () =>
      overLimitReconciliationWorker?.stop(),
    stopHealth: () => healthServer?.stop(),
    closeDb: db.closeDb,
    ...(options.shutdownObservability
      ? { shutdownObservability: options.shutdownObservability }
      : {}),
  }));

  try {
    if (env.health.enabled) {
      healthServer = await startHealthServer({
        port: env.health.port,
        host: env.health.host,
        db,
        isDraining: () => controller.isShuttingDown,
        getStatus: () => ({
          overLimitReconciliationWorker: overLimitReconciliationWorker !== null,
          pubsubPushServer: pubsubPushServer !== null,
        }),
      });
    }

    if (env.overLimitReconciliation.enabled && !controller.isShuttingDown) {
      // Not an outbox/message poller: a scheduled entitlement reconciliation with
      // no event source. Left running deliberately (it is not part of the
      // event-driven outbox surface).
      overLimitReconciliationWorker = startOverLimitReconciliationWorker({
        db,
        repos,
        config: env.overLimitReconciliation,
      });
    }
    if (env.pubsubPush.enabled && !controller.isShuttingDown) {
      // The only automatic runtime trigger. Stateful handlers (email/billing
      // outbox) get their DB + providers here; each loads and processes a single
      // row by id when its trigger arrives. No poller fallback.
      pubsubPushServer = await startPubSubPushServer({
        handlers: createPubSubHandlers({
          db,
          repos,
          emailProvider: createWorkerMailProvider(env.email),
          emailWorkerConfig: env.email.worker,
          billingStripe: createBillingStripeClient(env.stripe),
          billingLeaseSeconds: env.billingOutbox.leaseSeconds,
          billingMaxAttempts: env.billingOutbox.maxAttempts,
        }),
      });
    }

    if (controller.isShuttingDown) return;

    logger.info({
      msg: "Worker started (event-driven; no outbox/relay pollers)",
      health: healthServer ? env.health.port : "disabled",
      overLimitReconciliationWorker: overLimitReconciliationWorker
        ? "configured"
        : "disabled",
      pubsubPush: pubsubPushServer ? "configured" : "disabled",
    });
  } catch (err) {
    logger.error({ err, msg: "Worker failed to start" });
    try {
      if (pubsubPushServer) await pubsubPushServer.stop();
      if (overLimitReconciliationWorker)
        await overLimitReconciliationWorker.stop();
      if (healthServer) await healthServer.stop();
      await db.closeDb();
    } catch (cleanupErr) {
      logger.error({ err: cleanupErr, msg: "Worker cleanup failed" });
    }
    await options.shutdownObservability?.();
    process.exit(1);
  }
};
