import path from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import type { AppDb } from "@/db/client";
import * as schema from "@/db/schema";

const migrationsFolder = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../db/migrations",
);

/**
 * In-memory SQLite running the exact production migrations. The returned
 * handle satisfies AppDb, so repositories and sync runners are tested against
 * the same code paths the device executes.
 */
export const makeTestDb = (): AppDb => {
  const sqlite = new Database(":memory:");
  sqlite.pragma("foreign_keys = ON");
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder });
  return db;
};
