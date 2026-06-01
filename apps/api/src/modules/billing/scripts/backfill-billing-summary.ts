import { createDbProvider, workspaceBilling } from "@runsheet/database";
import {
  initObservability,
  logger,
  type ObservabilityHandle,
} from "@runsheet/observability";
import { isNotNull } from "drizzle-orm";
import { env } from "@/app/config";
import { enqueueSyncBillingSummary } from "../helpers/enqueue-sync-billing-summary";

let observability: ObservabilityHandle | undefined;

const main = async (): Promise<void> => {
  observability = initObservability({
    service: "api-billing-summary-backfill",
    environment: env.NODE_ENV,
    logLevel: env.isProduction ? "info" : "debug",
    pretty: !env.isProduction,
    ...env.observability,
  });

  const provider = createDbProvider(env.DATABASE_URL);
  if (!provider.isConfigured) {
    logger.error({
      msg: "DATABASE_URL is required to run billing summary backfill",
    });
    process.exitCode = 1;
    return;
  }

  try {
    const eligible = await provider
      .getDb()
      .select({
        workspaceId: workspaceBilling.workspaceId,
        stripeSubscriptionId: workspaceBilling.stripeSubscriptionId,
      })
      .from(workspaceBilling)
      .where(isNotNull(workspaceBilling.stripeCustomerId));

    let enqueued = 0;
    for (const row of eligible) {
      await enqueueSyncBillingSummary(provider.getRepos(), {
        workspaceId: row.workspaceId,
        reason: "backfill",
        stripeSubscriptionId: row.stripeSubscriptionId,
      });
      enqueued += 1;
      logger.info({
        workspace_id: row.workspaceId,
        enqueued,
        eligible: eligible.length,
        msg: "billing.summary.backfill.enqueued",
      });
    }

    logger.info({
      eligible: eligible.length,
      enqueued,
      skipped: 0,
      msg: "billing.summary.backfill.complete",
    });
  } finally {
    await provider.closeDb();
  }
};

main()
  .catch((err) => {
    logger.error({ err, msg: "billing summary backfill failed" });
    process.exitCode = 1;
  })
  .finally(async () => {
    await observability?.shutdown();
  });
