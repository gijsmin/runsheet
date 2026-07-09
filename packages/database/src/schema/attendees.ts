import { generateAccessKey } from "@runsheet/auth/access-key";
import { sql } from "drizzle-orm";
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
  varchar,
} from "drizzle-orm/pg-core";
import { attendeeSourceValues, attendeeStatusValues } from "../enums";
import { events } from "./events";
import { guestlists } from "./guestlists";
import { orders } from "./orders";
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
    // Partner order the row belongs to (spec 0032): internally created
    // attendees keep this null; portal-created ones set it together with
    // `source = 'order_portal'` (0033 writes them).
    orderId: uuid("order_id").references((): AnyPgColumn => orders.id, {
      onDelete: "restrict",
    }),
    // Current reviewer note (spec 0032 D6): shown beside the row status; cleared
    // when a declined row returns to pending. History lives in activity only.
    reviewNote: text("review_note"),
    // Server-allocated per event; never client-supplied. Soft-deleted rows keep
    // their number so it is never reused (allocator selects max + 1, not count).
    displayNumber: integer("display_number").notNull(),
    name: text("name").notNull(),
    email: text("email"),
    status: attendeeStatusEnum("status").notNull().default("approved"),
    // External access (spec 0037): a per-attendee bearer access key powering the
    // clean external URLs (/a /b /f /o), stored directly (24 [A-Za-z0-9] chars,
    // never hashed) + open tracking. Required for every attendee — allocated by
    // the CSPRNG default at insert (like `id`); rotate via `setAccessKey`. Backed
    // by the partial unique index below.
    accessKey: varchar("access_key", { length: 24 })
      .notNull()
      .$defaultFn(() => generateAccessKey()),
    accessedAt: timestamp("accessed_at", { withTimezone: true }),
    accessCount: integer("access_count").notNull().default(0),
    createdBy: uuid("created_by").references((): AnyPgColumn => users.id, {
      onDelete: "set null",
    }),
    updatedBy: uuid("updated_by").references((): AnyPgColumn => users.id, {
      onDelete: "set null",
    }),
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
    // External access key: unique only among live (non-deleted) rows, so a
    // soft-deleted row keeps its key without blocking reuse and a collision is a
    // hard insert failure retried at creation/rotation (spec 0037). The key is
    // NOT NULL, so the partial predicate only needs the live-row filter.
    uniqueIndex("attendees_access_key_unique")
      .on(t.accessKey)
      .where(sql`${t.deletedAt} IS NULL`),
    index("attendees_order_deleted_idx").on(t.orderId, t.deletedAt),
  ],
);

export type Attendee = typeof attendees.$inferSelect;
export type NewAttendee = typeof attendees.$inferInsert;
