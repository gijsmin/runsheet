import { runOverLimitReconciliationOnce } from "@runsheet/billing/over-limit";
import { createDbProvider } from "@runsheet/database";
import {
  initObservability,
  logger,
  type ObservabilityHandle,
} from "@runsheet/observability";
import { env } from "@/config";

let observability: ObservabilityHandle | undefined;

const main = async (): Promise<void> => {
  observability = initObservability({
    service: "worker-over-limit-reconciliation",
    environment: env.NODE_ENV,
    logLevel: env.isProduction ? "info" : "debug",
    pretty: !env.isProduction,
    ...env.observability,
  });

  const provider = createDbProvider(env.DATABASE_URL, env.databasePool);
  if (!provider.isConfigured) {
    throw new Error(
      "DATABASE_URL is required to run over-limit reconciliation",
    );
  }

  try {
    await runOverLimitReconciliationOnce(
      {
        db: provider,
        repos: provider.getRepos(),
      },
      {
        batchSize: env.overLimitReconciliation.batchSize,
        logger,
      },
    );
  } finally {
    await provider.closeDb();
  }
};

// Force an explicit exit so a stalled pool drain cannot keep the process alive.
let exitCode = 0;
main()
  .catch((err) => {
    logger.error({ err, msg: "over-limit reconciliation failed" });
    exitCode = 1;
  })
  .finally(async () => {
    await observability?.shutdown();
    process.exit(exitCode);
  });
