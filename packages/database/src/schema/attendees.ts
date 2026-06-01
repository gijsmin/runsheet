import {
  type AnyPgColumn,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { attendeeSourceValues, attendeeStatusValues } from "../enums";
import { events } from "./events";
import { guestlists } from "./guestlists";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const attendeeStatusEnum = pgEnum(
  "attendee_status",
  attendeeStatusValues,
);
export const attendeeSourceEnum = pgEnum(
  "attendee_source",
  attendeeSourceValues,
);

export const attendees = pgTable(
  "attendees",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references((): AnyPgColumn => workspaces.id, { onDelete: "cascade" }),
    eventId: uuid("event_id")
      .notNull()
      .references((): AnyPgColumn => events.id, { onDelete: "cascade" }),
    guestlistId: uuid("guestlist_id")
      .notNull()
      .references((): AnyPgColumn => guestlists.id, { onDelete: "restrict" }),
    source: attendeeSourceEnum("source").notNull().default("internal"),
    // Server-allocated per event; never client-supplied. Soft-deleted rows keep
    // their number so it is never reused (allocator selects max + 1, not count).
    displayNumber: integer("display_number").notNull(),
    name: text("name").notNull(),
    email: text("email"),
    status: attendeeStatusEnum("status").notNull().default("approved"),
    createdByUserId: uuid("created_by_user_id").references(
      (): AnyPgColumn => users.id,
      { onDelete: "set null" },
    ),
    updatedByUserId: uuid("updated_by_user_id").references(
      (): AnyPgColumn => users.id,
      { onDelete: "set null" },
    ),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("attendees_event_display_number_unique").on(
      t.eventId,
      t.displayNumber,
    ),
    // Default grouped listing order: status -> display_number -> id, filtered by
    // event + deleted_at. Non-partial for consistency with guestlists.ts.
    index("attendees_event_listing_idx").on(
      t.eventId,
      t.deletedAt,
      t.status,
      t.displayNumber,
      t.id,
    ),
    // Same listing order narrowed to a single guestlist filter.
    index("attendees_event_guestlist_listing_idx").on(
      t.eventId,
      t.guestlistId,
      t.deletedAt,
      t.status,
      t.displayNumber,
      t.id,
    ),
  ],
);

export type Attendee = typeof attendees.$inferSelect;
export type NewAttendee = typeof attendees.$inferInsert;
