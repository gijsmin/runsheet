import {
  type AnyPgColumn,
  index,
  pgEnum,
  pgTable,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import {
  assignedItemStatusValues,
  issuedByActorTypeValues,
  issueSourceValues,
} from "../enums";
import { attendees } from "./attendees";
import { eventDates } from "./event-dates";
import { events } from "./events";
import { items } from "./items";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const assignedItemStatusEnum = pgEnum(
  "assigned_item_status",
  assignedItemStatusValues,
);

export const issueSourceEnum = pgEnum("issue_source", issueSourceValues);

export const issuedByActorTypeEnum = pgEnum(
  "issued_by_actor_type",
  issuedByActorTypeValues,
);

// Internal assignment creates approved rows and removes them via soft-delete.
// The issuing columns (issued_at / issued_by_* / issue_source) are live as of
// 0035; order_id (owned by 0032) and download_file_id (Briefing/downloads)
// remain reserved and intentionally absent.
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
    attendeeId: uuid("attendee_id")
      .notNull()
      .references((): AnyPgColumn => attendees.id, { onDelete: "cascade" }),
    itemId: uuid("item_id")
      .notNull()
      .references((): AnyPgColumn => items.id, { onDelete: "restrict" }),
    eventDateId: uuid("event_date_id").references(
      (): AnyPgColumn => eventDates.id,
      { onDelete: "restrict" },
    ),
    status: assignedItemStatusEnum("status").notNull().default("approved"),
    createdByUserId: uuid("created_by_user_id").references(
      (): AnyPgColumn => users.id,
      { onDelete: "set null" },
    ),
    // Issuing state (0035). `issued_at IS NULL` means not issued; no backfill.
    // The actor is polymorphic (user/system/partner_contact) so `issued_by_actor_id`
    // carries no FK. Undo-issue clears all four back to NULL.
    issuedAt: timestamp("issued_at", { withTimezone: true }),
    issuedByActorType: issuedByActorTypeEnum("issued_by_actor_type"),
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
  ],
);

export type AssignedItem = typeof assignedItems.$inferSelect;
export type NewAssignedItem = typeof assignedItems.$inferInsert;
