import { existsSync } from "node:fs";
import path from "node:path";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import * as schema from "../../schema";
import type { Db } from "../../types";

export const getTestDatabaseUrl = (): string | null =>
  process.env.TEST_DATABASE_URL || null;

const MIGRATIONS_FOLDER = path.resolve(__dirname, "../../../migrations");

let migrationsApplied = false;

export const runTestMigrations = async (url: string): Promise<void> => {
  if (migrationsApplied) return;
  if (!existsSync(path.join(MIGRATIONS_FOLDER, "meta", "_journal.json"))) {
    migrationsApplied = true;
    return;
  }
  const client = postgres(url, { max: 1 });
  try {
    const db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
    migrationsApplied = true;
  } finally {
    await client.end({ timeout: 5 });
  }
};

// Truncates every application table in the public schema. Derived from the
// catalog (not a hard-coded list) so new tables never silently leak state
// between tests. The drizzle migrations table lives in the `drizzle` schema, so
// it is left untouched.
export const truncateAll = async (db: Db): Promise<void> => {
  const rows = await db.execute<{ tablename: string }>(
    sql`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`,
  );
  const tables = rows.map((row) => `"${row.tablename}"`);
  if (tables.length === 0) return;
  await db.execute(
    sql.raw(`TRUNCATE TABLE ${tables.join(", ")} RESTART IDENTITY CASCADE`),
  );
};
