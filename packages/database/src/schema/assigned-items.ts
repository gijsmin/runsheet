import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  check,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import {
  actorTypeValues,
  assignedItemStatusValues,
  issueSourceValues,
} from "../enums";
import { attendees } from "./attendees";
import { eventDates } from "./event-dates";
import { events } from "./events";
import { items } from "./items";
import { itemRequestScopeEnum, orders } from "./orders";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const assignedItemStatusEnum = pgEnum(
  "assigned_item_status",
  assignedItemStatusValues,
);

export const issueSourceEnum = pgEnum("issue_source", issueSourceValues);

export const actorTypeEnum = pgEnum("actor_type", actorTypeValues);

// Internal assignment creates approved rows and removes them via soft-delete.
// The issuing columns (issued_at / issued_by_* / issue_source) are live as of
// 0035; download_file_id (Briefing/downloads) remains reserved and
// intentionally absent. One table carries both request scopes (spec 0032 D1):
// `scope='attendee'` rows attach to a person (order_id set when the row came
// through a partner order), `scope='order'` rows attach to the order only.
// Attendee-keyed surfaces must filter `scope='attendee'`; issue actions on
// `scope='order'` rows are rejected (fulfillment for them is future).
export const assignedItems = pgTable(
  "assigned_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references((): AnyPgColumn => workspaces.id, { onDelete: "cascade" }),
    eventId: uuid("event_id")
      .notNull()
      .references((): AnyPgColumn => events.id, { onDelete: "cascade" }),
    attendeeId: uuid("attendee_id").references(
      (): AnyPgColumn => attendees.id,
      { onDelete: "cascade" },
    ),
    orderId: uuid("order_id").references((): AnyPgColumn => orders.id, {
      onDelete: "restrict",
    }),
    scope: itemRequestScopeEnum("scope").notNull().default("attendee"),
    itemId: uuid("item_id")
      .notNull()
      .references((): AnyPgColumn => items.id, { onDelete: "restrict" }),
    eventDateId: uuid("event_date_id").references(
      (): AnyPgColumn => eventDates.id,
      { onDelete: "restrict" },
    ),
    status: assignedItemStatusEnum("status").notNull().default("approved"),
    // Current reviewer note (spec 0032 D6): shown beside the row status; cleared
    // when a declined row returns to pending. History lives in activity only.
    reviewNote: text("review_note"),
    createdBy: uuid("created_by").references((): AnyPgColumn => users.id, {
      onDelete: "set null",
    }),
    // Issuing state (0035). `issued_at IS NULL` means not issued; no backfill.
    // The actor is polymorphic (user/system/partner_contact) so `issued_by_actor_id`
    // carries no FK. Undo-issue clears all four back to NULL.
    issuedAt: timestamp("issued_at", { withTimezone: true }),
    issuedByActorType: actorTypeEnum("issued_by_actor_type"),
    issuedByActorId: uuid("issued_by_actor_id"),
    issueSource: issueSourceEnum("issue_source"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("assigned_items_attendee_deleted_idx").on(t.attendeeId, t.deletedAt),
    index("assigned_items_item_deleted_idx").on(t.itemId, t.deletedAt),
    index("assigned_items_order_deleted_idx").on(t.orderId, t.deletedAt),
    // Exactly three row shapes (spec 0032): internal attendee item
    // (attendee, no order), partner-order attendee item (attendee + order),
    // and order-level item (order, no attendee).
    check(
      "assigned_items_scope_shape_check",
      sql`(${t.scope} = 'attendee' AND ${t.attendeeId} IS NOT NULL) OR (${t.scope} = 'order' AND ${t.attendeeId} IS NULL AND ${t.orderId} IS NOT NULL)`,
    ),
  ],
);

export type AssignedItem = typeof assignedItems.$inferSelect;
export type NewAssignedItem = typeof assignedItems.$inferInsert;
