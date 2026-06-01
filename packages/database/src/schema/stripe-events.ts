import { sql } from "drizzle-orm";
import {
  check,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { stripeEventProcessingStatusValues } from "../enums";

const sqlStringList = (values: readonly string[]): string =>
  values.map((value) => `'${value}'`).join(", ");

export const stripeEvents = pgTable(
  "stripe_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    stripeEventId: text("stripe_event_id").notNull(),
    eventType: text("event_type").notNull(),
    receivedAt: timestamp("received_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    processingStatus: text("processing_status").notNull().default("pending"),
    errorMessageRedacted: text("error_message_redacted"),
  },
  (t) => [
    uniqueIndex("stripe_events_event_id_idx").on(t.stripeEventId),
    index("stripe_events_status_received_idx").on(
      t.processingStatus,
      t.receivedAt,
    ),
    check(
      "stripe_events_status_check",
      sql.raw(
        `processing_status IN (${sqlStringList(stripeEventProcessingStatusValues)})`,
      ),
    ),
  ],
);

export type StripeEvent = typeof stripeEvents.$inferSelect;
export type NewStripeEvent = typeof stripeEvents.$inferInsert;
