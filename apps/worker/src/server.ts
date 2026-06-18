import type { BillingActionOutboxWorker } from "@runsheet/billing/outbox";
import type { OverLimitReconciliationWorker } from "@runsheet/billing/over-limit";
import { createBillingStripeClient } from "@runsheet/billing/stripe-client";
import { createDbProvider } from "@runsheet/database";
import type { EmailWorker } from "@runsheet/email/worker";
import { logger } from "@runsheet/observability";
import {
  startBillingOutboxBackstopWorker,
  startOverLimitReconciliationWorker,
} from "./billing/start";
import { env } from "./config";
import {
  createWorkerMailProvider,
  startEmailOutboxBackstopWorker,
} from "./email/start";
import { createPubSubHandlers } from "./handlers";
import { type HealthServer, startHealthServer } from "./health";
import { type PubSubPushServer, startPubSubPushServer } from "./pubsub/server";
import { installSignalHandlers } from "./shutdown";

export type WorkerServerOptions = {
  shutdownObservability?: () => Promise<void>;
};

// Window for the "recently failed" outbox health counts surfaced at /outbox.
const OUTBOX_HEALTH_FAILED_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Starts the worker's health, Pub/Sub push, backstop, and over-limit runtimes. */
export const start = async (
  options: WorkerServerOptions = {},
): Promise<void> => {
  const databaseUrl = env.DATABASE_URL;
  if (!databaseUrl) {
    logger.error({ msg: "Worker requires DATABASE_URL; exiting" });
    await options.shutdownObservability?.();
    process.exit(1);
  }

  // Pub/Sub push is the primary trigger for email/billing outbox rows
  // (sub-second delivery). The low-frequency durability backstops below recover
  // any committed row a swallowed publish or a crash stranded; if push is
  // disabled they still drain rows, just at the coarser backstop cadence.
  if (env.isProduction && !env.pubsubPush.enabled) {
    logger.warn({
      msg: "Pub/Sub push consumer is disabled in production; email/billing outbox rows will be processed only by the low-frequency durability backstop",
    });
  }

  const db = createDbProvider(databaseUrl, env.databasePool);
  const repos = db.getRepos();
  // Built once and shared by the push handlers and the backstop pollers. Both
  // are cheap to construct (the Stripe SDK is created lazily on first call).
  const emailProvider = createWorkerMailProvider(env.email);
  const billingStripe = createBillingStripeClient(env.stripe);

  let overLimitReconciliationWorker: OverLimitReconciliationWorker | null =
    null;
  let emailOutboxBackstopWorker: EmailWorker | null = null;
  let billingOutboxBackstopWorker: BillingActionOutboxWorker | null = null;
  let healthServer: HealthServer | null = null;
  let pubsubPushServer: PubSubPushServer | null = null;

  // Install handlers before starting anything so a SIGTERM mid-startup tears
  // down whatever is already running. Hooks read the mutable refs lazily.
  const controller = installSignalHandlers(() => ({
    stopPubSubPushServer: () => pubsubPushServer?.stop(),
    stopEmailOutboxBackstopWorker: () => emailOutboxBackstopWorker?.stop(),
    stopBillingOutboxBackstopWorker: () => billingOutboxBackstopWorker?.stop(),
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
          emailOutboxBackstopWorker: emailOutboxBackstopWorker !== null,
          billingOutboxBackstopWorker: billingOutboxBackstopWorker !== null,
        }),
        getOutboxHealth: async () => {
          const failedSince = new Date(
            Date.now() - OUTBOX_HEALTH_FAILED_WINDOW_MS,
          );
          const [email, billing] = await Promise.all([
            repos.emailOutbox.health(failedSince),
            repos.billingActionOutbox.health(failedSince),
          ]);
          return { email, billing };
        },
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

    // Durability backstops: re-dispatch committed outbox rows a swallowed
    // post-commit publish (or a crash before publish) left undelivered. They
    // claim with `FOR UPDATE SKIP LOCKED` and settle idempotently, so they
    // never double-deliver rows the push handler already processed.
    if (env.email.backstop.enabled && !controller.isShuttingDown) {
      emailOutboxBackstopWorker = startEmailOutboxBackstopWorker({
        db,
        repos,
        provider: emailProvider,
        config: env.email.worker,
        pollIntervalMs: env.email.backstop.pollIntervalMs,
      });
    }
    if (env.billingOutbox.backstop.enabled && !controller.isShuttingDown) {
      billingOutboxBackstopWorker = startBillingOutboxBackstopWorker({
        db,
        repos,
        billingStripe,
        pollIntervalMs: env.billingOutbox.backstop.pollIntervalMs,
        leaseSeconds: env.billingOutbox.leaseSeconds,
        maxAttempts: env.billingOutbox.maxAttempts,
      });
    }

    if (env.pubsubPush.enabled && !controller.isShuttingDown) {
      // The primary runtime trigger. Stateful handlers (email/billing outbox)
      // get their DB + providers here; each loads and processes a single row by
      // id when its trigger arrives.
      pubsubPushServer = await startPubSubPushServer({
        handlers: createPubSubHandlers({
          db,
          repos,
          emailProvider,
          emailWorkerConfig: env.email.worker,
          billingStripe,
          billingLeaseSeconds: env.billingOutbox.leaseSeconds,
          billingMaxAttempts: env.billingOutbox.maxAttempts,
        }),
      });
    }

    if (controller.isShuttingDown) return;

    logger.info({
      msg: "Worker started (Pub/Sub push primary; outbox durability backstop)",
      health: healthServer ? env.health.port : "disabled",
      overLimitReconciliationWorker: overLimitReconciliationWorker
        ? "configured"
        : "disabled",
      emailOutboxBackstop: emailOutboxBackstopWorker
        ? "configured"
        : "disabled",
      billingOutboxBackstop: billingOutboxBackstopWorker
        ? "configured"
        : "disabled",
      pubsubPush: pubsubPushServer ? "configured" : "disabled",
    });
  } catch (err) {
    logger.error({ err, msg: "Worker failed to start" });
    try {
      if (pubsubPushServer) await pubsubPushServer.stop();
      if (emailOutboxBackstopWorker) await emailOutboxBackstopWorker.stop();
      if (billingOutboxBackstopWorker) await billingOutboxBackstopWorker.stop();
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
