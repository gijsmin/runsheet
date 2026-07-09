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
import { events } from "./events";
import { items } from "./items";
import { orders, itemRequestScopeEnum } from "./orders";
import { workspaces } from "./workspaces";

/**
 * What the partner may request for one order: per `(item, event_date?, scope)`
 * cell with a quantity `limit`. Scope/catalog compatibility with
 * `items.assignment_scope` is a cross-table rule enforced at the write path,
 * not here. An item allocated to the same order in both scopes is two rows.
 */
export const orderItemAllocations = pgTable(
  "order_item_allocations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references((): AnyPgColumn => workspaces.id, { onDelete: "cascade" }),
    eventId: uuid("event_id")
      .notNull()
      .references((): AnyPgColumn => events.id, { onDelete: "cascade" }),
    orderId: uuid("order_id")
      .notNull()
      .references((): AnyPgColumn => orders.id, { onDelete: "cascade" }),
    itemId: uuid("item_id")
      .notNull()
      .references((): AnyPgColumn => items.id, { onDelete: "restrict" }),
    eventDateId: uuid("event_date_id").references(
      (): AnyPgColumn => eventDates.id,
      { onDelete: "restrict" },
    ),
    scope: itemRequestScopeEnum("scope").notNull(),
    limit: integer("limit").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    // Uniqueness across the nullable date: one undated slot and one slot per
    // date, each per scope.
    uniqueIndex("order_item_allocations_undated_slot_unique")
      .on(t.orderId, t.itemId, t.scope)
      .where(sql`${t.eventDateId} IS NULL`),
    uniqueIndex("order_item_allocations_dated_slot_unique")
      .on(t.orderId, t.itemId, t.eventDateId, t.scope)
      .where(sql`${t.eventDateId} IS NOT NULL`),
    index("order_item_allocations_order_idx").on(t.orderId),
    check(
      "order_item_allocations_limit_non_negative_check",
      sql`${t.limit} >= 0`,
    ),
  ],
);

export type OrderItemAllocation = typeof orderItemAllocations.$inferSelect;
export type NewOrderItemAllocation = typeof orderItemAllocations.$inferInsert;
