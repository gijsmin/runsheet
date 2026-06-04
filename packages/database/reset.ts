import { createInterface } from "node:readline/promises";
import { loadRootEnv } from "@runsheet/config/load-env";
import postgres from "postgres";

// Run via `node` (Node strips the TypeScript types), outside the API config, so
// load the repo-root `.env` to populate DATABASE_URL (same as drizzle.config.ts).
loadRootEnv();

/** Parses host/database from a connection string for display, never the password. */
const describeTarget = (databaseUrl: string): string => {
  try {
    const url = new URL(databaseUrl);
    const database = url.pathname.replace(/^\//, "") || "(default)";
    return `${url.host}/${database}`;
  } catch {
    return "(unparseable DATABASE_URL)";
  }
};

/** True when the run should skip the interactive prompt: `--force`/`-y`, or a non-TTY stdin (CI, piped). */
const shouldSkipPrompt = (): boolean => {
  const argv = process.argv.slice(2);
  if (argv.includes("--force") || argv.includes("-y")) return true;
  return !process.stdin.isTTY;
};

/** Asks the operator to confirm the destructive drop. Returns true only on an explicit yes. */
const confirm = async (target: string): Promise<boolean> => {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await rl.question(
      `This will DROP SCHEMA public on ${target} and DELETE ALL DATA.\nContinue? [y/N] `,
    );
    return /^y(es)?$/i.test(answer.trim());
  } finally {
    rl.close();
  }
};

const main = async (): Promise<void> => {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    process.stderr.write("DATABASE_URL is required to run db:reset:schema\n");
    process.exitCode = 1;
    return;
  }

  const target = describeTarget(databaseUrl);
  if (!shouldSkipPrompt() && !(await confirm(target))) {
    process.stdout.write("Aborted. No changes made.\n");
    return;
  }

  const pg = postgres(databaseUrl, { max: 1 });
  try {
    process.stdout.write(
      `Dropping and recreating schema public on ${target}…\n`,
    );
    await pg.unsafe("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
    process.stdout.write("Schema reset complete.\n");
  } finally {
    await pg.end({ timeout: 5 });
  }
};

main().catch((err) => {
  process.stderr.write(`db:reset:schema failed: ${String(err)}\n`);
  process.exitCode = 1;
});
