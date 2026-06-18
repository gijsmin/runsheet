import { sql } from "drizzle-orm";
import {
  check,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./users";

/**
 * Unified login-identity table. One row per (provider, providerAccountId) globally.
 *
 * Password auth: `provider = "password"`, `providerAccountId = normalizedEmail`,
 * `passwordHash` set. Future OAuth: `provider = "google"` etc.,
 * `providerAccountId = subject id from provider`, `passwordHash = null`.
 *
 * `passwordHash` is nullable because OAuth identities have no password. A
 * check constraint enforces a hash on `provider = "password"` rows.
 */
export const authIdentities = pgTable(
  "auth_identities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    email: text("email"),
    passwordHash: text("password_hash"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("auth_identities_provider_account_unique").on(
      t.provider,
      t.providerAccountId,
    ),
    uniqueIndex("auth_identities_user_provider_unique").on(
      t.userId,
      t.provider,
    ),
    check(
      "auth_identities_password_hash_check",
      sql`${t.provider} <> 'password' OR ${t.passwordHash} IS NOT NULL`,
    ),
  ],
);

export type AuthIdentity = typeof authIdentities.$inferSelect;
export type NewAuthIdentity = typeof authIdentities.$inferInsert;
