import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { billingActionOutboxStatusValues } from "../enums";
import { workspaces } from "./workspaces";

const sqlStringList = (values: readonly string[]): string =>
  values.map((value) => `'${value}'`).join(", ");

export type BillingActionOutboxPayload = Record<string, unknown>;

export const billingActionOutbox = pgTable(
  "billing_action_outbox",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    actionType: text("action_type").notNull(),
    payload: jsonb("payload")
      .$type<BillingActionOutboxPayload>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    stripeSubscriptionId: text("stripe_subscription_id"),
    status: text("status").notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    nextRetryAt: timestamp("next_retry_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    lockedAt: timestamp("locked_at", { withTimezone: true }),
    lockedBy: text("locked_by"),
    lastErrorRedacted: text("last_error_redacted"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
  },
  (t) => [
    index("billing_action_outbox_drain_idx")
      .on(t.nextRetryAt)
      .where(sql`${t.status} IN ('pending', 'failed')`),
    index("billing_action_outbox_processing_idx")
      .on(t.lockedAt)
      .where(sql`${t.status} = 'processing'`),
    check(
      "billing_action_outbox_status_check",
      sql.raw(`status IN (${sqlStringList(billingActionOutboxStatusValues)})`),
    ),
    check("billing_action_outbox_attempts_check", sql`${t.attempts} >= 0`),
    check(
      "billing_action_outbox_payload_check",
      sql`jsonb_typeof(${t.payload}) = 'object'`,
    ),
  ],
);

export type BillingActionOutbox = typeof billingActionOutbox.$inferSelect;
export type NewBillingActionOutbox = typeof billingActionOutbox.$inferInsert;
