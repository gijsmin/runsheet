import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  check,
  index,
  integer,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { eventDates } from "./event-dates";
import { items } from "./items";
import { workspaces } from "./workspaces";

export const itemDateLimits = pgTable(
  "item_date_limits",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references((): AnyPgColumn => workspaces.id, { onDelete: "cascade" }),
    itemId: uuid("item_id")
      .notNull()
      .references((): AnyPgColumn => items.id, { onDelete: "cascade" }),
    eventDateId: uuid("event_date_id")
      .notNull()
      .references((): AnyPgColumn => eventDates.id),
    limit: integer("limit").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("item_date_limits_item_event_date_unique").on(
      t.itemId,
      t.eventDateId,
    ),
    index("item_date_limits_event_date_idx").on(t.eventDateId),
    check("item_date_limits_limit_positive_check", sql`${t.limit} > 0`),
  ],
);

export type ItemDateLimit = typeof itemDateLimits.$inferSelect;
export type NewItemDateLimit = typeof itemDateLimits.$inferInsert;
