import { createDbProvider } from "@runsheet/database";
import {
  initObservability,
  logger,
  type ObservabilityHandle,
} from "@runsheet/observability";
import { env } from "@/app/config";
import type { AppSeedSummary } from "@/modules/seed-data/data";
import { seedAppData } from "@/modules/seed-data/data";
import { seedSystemData } from "@/modules/seed-data/system";

let observability: ObservabilityHandle | undefined;

const main = async (): Promise<void> => {
  observability = initObservability({
    service: "api-seed",
    environment: env.NODE_ENV,
    logLevel: env.isProduction ? "info" : "debug",
    pretty: !env.isProduction,
    ...env.observability,
  });

  const provider = createDbProvider(env.DATABASE_URL);
  if (!provider.isConfigured) {
    logger.error({ msg: "DATABASE_URL is required to run db:seed" });
    process.exitCode = 1;
    return;
  }

  try {
    const summary = await provider.transaction(async ({ db, repos }) => {
      await seedSystemData(db);
      return seedAppData(repos);
    });
    logger.info({ msg: "seed complete" });
    printSummary(summary);
  } finally {
    await provider.closeDb();
  }
};

/** Writes the human-facing seed summary to stdout (intentional CLI output, not structured logging). */
const printSummary = (summary: AppSeedSummary): void => {
  const dashboardOrigin = env.dashboardOrigins[0] ?? "http://localhost:3300";
  const { email, rawToken } = summary.pendingInvitation;
  const lines = [
    "",
    "Seed complete.",
    "Login: admin@runsheet.events / Password123!",
    "Workspace: runsheet",
    "",
    "Pending invitation:",
    `  Email: ${email}`,
  ];
  if (env.isProduction) {
    lines.push("  Token: hidden in production output");
  } else {
    lines.push(
      `  Token: ${rawToken}`,
      `  Accept URL: ${dashboardOrigin}/invite/${encodeURIComponent(rawToken)}`,
    );
  }
  process.stdout.write(`${lines.join("\n")}\n`);
};

main()
  .catch((err) => {
    logger.error({ err, msg: "seed failed" });
    process.exitCode = 1;
  })
  .finally(async () => {
    await observability?.shutdown();
  });
