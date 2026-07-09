import {
  type AnyPgColumn,
  index,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { events } from "./events";
import { guestlists } from "./guestlists";
import { orders } from "./orders";
import { workspaces } from "./workspaces";

/**
 * Guestlists the partner may submit attendees into for one order. Capacity is
 * order-level `orders.max_attendees`; per-guestlist caps are future.
 */
export const orderGuestlistAccess = pgTable(
  "order_guestlist_access",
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
    guestlistId: uuid("guestlist_id")
      .notNull()
      .references((): AnyPgColumn => guestlists.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("order_guestlist_access_order_guestlist_unique").on(
      t.orderId,
      t.guestlistId,
    ),
    index("order_guestlist_access_order_idx").on(t.orderId),
  ],
);

export type OrderGuestlistAccess = typeof orderGuestlistAccess.$inferSelect;
export type NewOrderGuestlistAccess = typeof orderGuestlistAccess.$inferInsert;
