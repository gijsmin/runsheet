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

export const emailChangeRequests = pgTable(
  "email_change_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    oldEmail: text("old_email").notNull(),
    newEmail: text("new_email").notNull(),
    tokenHash: varchar("token_hash", { length: 24 }).notNull(),
    cancelTokenHash: varchar("cancel_token_hash", { length: 24 }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    requestedIp: text("requested_ip"),
    requestedUserAgent: text("requested_user_agent"),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    supersededAt: timestamp("superseded_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("email_change_requests_token_hash_idx").on(t.tokenHash),
    uniqueIndex("email_change_requests_cancel_token_hash_idx").on(
      t.cancelTokenHash,
    ),
    uniqueIndex("email_change_requests_user_active_idx")
      .on(t.userId)
      .where(
        sql`${t.consumedAt} IS NULL AND ${t.cancelledAt} IS NULL AND ${t.supersededAt} IS NULL`,
      ),
    index("email_change_requests_user_id_idx").on(t.userId),
    index("email_change_requests_new_email_idx").on(t.newEmail),
    check(
      "email_change_requests_terminal_state_check",
      sql`(CASE WHEN ${t.consumedAt} IS NULL THEN 0 ELSE 1 END
         + CASE WHEN ${t.cancelledAt} IS NULL THEN 0 ELSE 1 END
         + CASE WHEN ${t.supersededAt} IS NULL THEN 0 ELSE 1 END) <= 1`,
    ),
  ],
);

export type EmailChangeRequest = typeof emailChangeRequests.$inferSelect;
export type NewEmailChangeRequest = typeof emailChangeRequests.$inferInsert;
