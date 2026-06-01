import { sql } from "drizzle-orm";
import {
  check,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { users } from "./users";

export const emailVerifications = pgTable(
  "email_verifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 24 }).notNull(),
    emailAtRequestTime: text("email_at_request_time").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    requestedIp: text("requested_ip"),
    requestedUserAgent: text("requested_user_agent"),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    supersededAt: timestamp("superseded_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("email_verifications_token_hash_idx").on(t.tokenHash),
    uniqueIndex("email_verifications_user_active_idx")
      .on(t.userId)
      .where(sql`${t.consumedAt} IS NULL AND ${t.supersededAt} IS NULL`),
    index("email_verifications_user_id_idx").on(t.userId),
    check(
      "email_verifications_consumed_or_superseded_check",
      sql`${t.consumedAt} IS NULL OR ${t.supersededAt} IS NULL`,
    ),
  ],
);

export type EmailVerification = typeof emailVerifications.$inferSelect;
export type NewEmailVerification = typeof emailVerifications.$inferInsert;
