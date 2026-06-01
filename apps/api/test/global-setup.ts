import postgres from "postgres";
import { INTEGRATION_TEST_WORKERS } from "./constants";
import { applyMigrations } from "./helpers/db";
import {
  databaseName,
  maintenanceDatabaseUrl,
  workerDatabaseUrl,
} from "./helpers/worker-db";

/**
 * Creates and migrates one Postgres database per Vitest worker so the integration
 * suite can run files in parallel: each worker truncates only its own database.
 * Runs once in the main process before any worker starts. No-op when no test
 * database is configured (the integration suites then self-skip).
 */
export default async function setup(): Promise<void> {
  try {
    process.loadEnvFile?.(".env.test");
  } catch {
    // .env.test is optional; TEST_DATABASE_URL may come from the ambient env.
  }
  const baseUrl = process.env.TEST_DATABASE_URL;
  if (!baseUrl) return;

  const baseName = databaseName(baseUrl);
  const admin = postgres(maintenanceDatabaseUrl(baseUrl), {
    max: 1,
    onnotice: () => {}, // silence "database ... does not exist, skipping" on first run
  });
  try {
    // DDL can't run through the prepared-statement protocol, so send it
    // unprepared. `name` is built from our own config (base name + worker
    // index), never user input. CREATE DATABASE serializes on the server, so
    // this loop stays sequential.
    for (let id = 1; id <= INTEGRATION_TEST_WORKERS; id++) {
      const name = `${baseName}_${id}`;
      await admin.unsafe(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
      await admin.unsafe(`CREATE DATABASE "${name}"`);
    }
  } finally {
    await admin.end({ timeout: 5 });
  }

  await Promise.all(
    Array.from({ length: INTEGRATION_TEST_WORKERS }, (_, index) =>
      applyMigrations(workerDatabaseUrl(baseUrl, index + 1)),
    ),
  );
}
