import fs from "node:fs";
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

/** Runs the migrator again on an existing handle — an app restart in test form. */
export const remigrateTestDb = (db: AppDb): void => {
  // Test handles are always better-sqlite3-backed; AppDb just erases that.
  migrate(db as ReturnType<typeof drizzle<typeof schema>>, {
    migrationsFolder,
  });
};

type JournalEntry = { idx: number; tag: string };

const journalEntries = (): JournalEntry[] =>
  (
    JSON.parse(
      fs.readFileSync(
        path.join(migrationsFolder, "meta/_journal.json"),
        "utf8",
      ),
    ) as { entries: JournalEntry[] }
  ).entries;

const applyTag = (sqlite: Database.Database, tag: string): void => {
  const file = fs.readFileSync(
    path.join(migrationsFolder, `${tag}.sql`),
    "utf8",
  );
  for (const statement of file.split("--> statement-breakpoint")) {
    sqlite.exec(statement);
  }
};

/**
 * Builds a database that lived at migration `uptoIdx`, got populated there,
 * and then upgraded to the current head — the on-device upgrade path.
 * `migrate()` cannot stop at a tag, so migrations are applied file-by-file
 * exactly as the production migrator does (split on the breakpoint marker).
 * Seed SQL must use the column set that existed at `uptoIdx`.
 */
export const makeUpgradeTestDb = (
  seedSql: readonly string[],
  uptoIdx = 1,
): AppDb => {
  const sqlite = new Database(":memory:");
  sqlite.pragma("foreign_keys = ON");
  const entries = journalEntries();
  for (const entry of entries.filter((e) => e.idx <= uptoIdx)) {
    applyTag(sqlite, entry.tag);
  }
  for (const statement of seedSql) sqlite.exec(statement);
  for (const entry of entries.filter((e) => e.idx > uptoIdx)) {
    applyTag(sqlite, entry.tag);
  }
  return drizzle(sqlite, { schema });
};
