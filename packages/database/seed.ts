import { DEV_DEFAULT_TOKEN_SECRET } from "@runsheet/auth/hashing";
import { loadRootEnv } from "@runsheet/config/load-env";
import { createDbProvider } from "./src/index";
import {
  type AppSeedSummary,
  seedAppData,
  seedSystemData,
} from "./src/seed/index";

// Run via `tsx`, outside the API config, so load the repo-root `.env` to
// populate DATABASE_URL / TOKEN_SECRET (same pattern as reset.ts and
// drizzle.config.ts). Real platform env always wins.
loadRootEnv();

const main = async (): Promise<void> => {
  const provider = createDbProvider(process.env.DATABASE_URL);
  if (!provider.isConfigured) {
    process.stderr.write("DATABASE_URL is required to run db:seed\n");
    process.exitCode = 1;
    return;
  }

  // Seeded invitation-token hashes must match what the API computes: it resolves
  // TOKEN_SECRET the same way (the env value, else the shared dev default).
  const tokenSecret = process.env.TOKEN_SECRET ?? DEV_DEFAULT_TOKEN_SECRET;

  try {
    const summary = await provider.transaction(async ({ db, repos }) => {
      await seedSystemData(db);
      return seedAppData(db, repos, { tokenSecret });
    });
    printSummary(summary);
  } finally {
    await provider.closeDb();
  }
};

/** Writes the human-facing seed summary to stdout (intentional CLI output). */
const printSummary = (summary: AppSeedSummary): void => {
  const isProduction = process.env.NODE_ENV === "production";
  const dashboardOrigin =
    process.env.DASHBOARD_ORIGIN?.split(",")[0]?.trim() ||
    "http://localhost:3300";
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
  if (isProduction) {
    lines.push("  Token: hidden in production output");
  } else {
    lines.push(
      `  Token: ${rawToken}`,
      `  Accept URL: ${dashboardOrigin}/invite/${encodeURIComponent(rawToken)}`,
    );
  }
  process.stdout.write(`${lines.join("\n")}\n`);
};

main().catch((err) => {
  process.stderr.write(`seed failed: ${String(err)}\n`);
  process.exitCode = 1;
});
