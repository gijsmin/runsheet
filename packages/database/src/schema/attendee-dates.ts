import {
  type AnyPgColumn,
  index,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { attendees } from "./attendees";
import { eventDates } from "./event-dates";
import { workspaces } from "./workspaces";

// Join table: the event dates an attendee is expected/allowed to participate in.
// No rows means the attendee has no date scope yet (only valid for events with no
// dates). `event_date_id` intentionally has no cascade — single event-date
// deletion is blocked by a preflight in the events module; full event deletion
// still cascades cleanly through the attendee cascade. Mirrors `item_dates`.
export const attendeeDates = pgTable(
  "attendee_dates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references((): AnyPgColumn => workspaces.id, { onDelete: "cascade" }),
    attendeeId: uuid("attendee_id")
      .notNull()
      .references((): AnyPgColumn => attendees.id, { onDelete: "cascade" }),
    eventDateId: uuid("event_date_id")
      .notNull()
      .references((): AnyPgColumn => eventDates.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("attendee_dates_attendee_event_date_unique").on(
      t.attendeeId,
      t.eventDateId,
    ),
    index("attendee_dates_event_date_idx").on(t.eventDateId),
  ],
);

export type AttendeeDate = typeof attendeeDates.$inferSelect;
export type NewAttendeeDate = typeof attendeeDates.$inferInsert;
