import {
  type AnyPgColumn,
  index,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { eventDates } from "./event-dates";
import { items } from "./items";
import { workspaces } from "./workspaces";

export const itemDates = pgTable(
  "item_dates",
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
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("item_dates_item_event_date_unique").on(
      t.itemId,
      t.eventDateId,
    ),
    index("item_dates_event_date_idx").on(t.eventDateId),
  ],
);

export type ItemDate = typeof itemDates.$inferSelect;
export type NewItemDate = typeof itemDates.$inferInsert;
