import { existsSync } from "node:fs";
import path from "node:path";
import type { Db } from "@runsheet/database";
import * as schema from "@runsheet/database";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

export const getTestDatabaseUrl = (): string | null =>
  process.env.TEST_DATABASE_URL || null;

const MIGRATIONS_FOLDER = path.resolve(
  __dirname,
  "../../../../packages/database/migrations",
);

/**
 * Applies Drizzle migrations to the database at `url`. If the migrations folder
 * is absent (i.e. the project uses `db:push` for schema sync rather than
 * file-based migrations) this is a no-op. Used by global setup to prepare each
 * per-worker database, and by `runTestMigrations`.
 */
export const applyMigrations = async (url: string): Promise<void> => {
  if (!existsSync(path.join(MIGRATIONS_FOLDER, "meta", "_journal.json")))
    return;
  const client = postgres(url, { max: 1 });
  try {
    await migrate(drizzle(client, { schema }), {
      migrationsFolder: MIGRATIONS_FOLDER,
    });
  } finally {
    await client.end({ timeout: 5 });
  }
};

let migrationsApplied = false;

/** Applies migrations once per worker process (idempotent across test files). */
export const runTestMigrations = async (url: string): Promise<void> => {
  if (migrationsApplied) return;
  await applyMigrations(url);
  migrationsApplied = true;
};

export const truncateAll = async (db: Db): Promise<void> => {
  await db.execute(
    sql`TRUNCATE TABLE
      activity_log,
      email_change_requests,
      email_preferences,
      email_outbox,
      oauth_states,
      files,
      event_memberships,
      event_dates,
      events,
      workspace_invitations,
      email_verifications,
      password_resets,
      workspace_memberships,
      workspace_billing,
      stripe_events,
      billing_action_outbox,
      domain_events,
      roles,
      workspaces,
      auth_sessions,
      auth_identities,
      users
    RESTART IDENTITY CASCADE`,
  );
};
