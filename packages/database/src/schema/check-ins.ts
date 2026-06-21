import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  index,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { actorTypeEnum } from "./assigned-items";
import { attendees } from "./attendees";
import { eventDates } from "./event-dates";
import { events } from "./events";
import { workspaces } from "./workspaces";

// Check-in records (0035). Undo sets `undone_at`; the row is never deleted, so
// history is preserved and re-check-in after undo creates a new active row.
// There is no `deleted_at` — undo is the only reversal. The actor columns are
// polymorphic (user/system/partner_contact) with no FK, mirroring the issuing
// actor on `assigned_items`. `event_date_id` must belong to the same event as
// the attendee; that same-event boundary is validated in app code because the
// FK alone cannot enforce it.
export const checkIns = pgTable(
  "check_ins",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references((): AnyPgColumn => workspaces.id, { onDelete: "cascade" }),
    eventId: uuid("event_id")
      .notNull()
      .references((): AnyPgColumn => events.id, { onDelete: "cascade" }),
    eventDateId: uuid("event_date_id").references(
      (): AnyPgColumn => eventDates.id,
      { onDelete: "restrict" },
    ),
    attendeeId: uuid("attendee_id")
      .notNull()
      .references((): AnyPgColumn => attendees.id, { onDelete: "cascade" }),
    checkedInAt: timestamp("checked_in_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    checkedInByActorType: actorTypeEnum("checked_in_by_actor_type"),
    checkedInByActorId: uuid("checked_in_by_actor_id"),
    undoneAt: timestamp("undone_at", { withTimezone: true }),
    undoneByActorType: actorTypeEnum("undone_by_actor_type"),
    undoneByActorId: uuid("undone_by_actor_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    // Exactly one active check-in per attendee *per date*: each event date the
    // attendee attends is checked in (and undone) independently. `event_date_id`
    // is nullable and unique indexes treat NULLs as distinct, so a second partial
    // index caps the date-less case at one active null-date row per attendee.
    // The partial uniques are the hard race guard; the check-in transaction also
    // row-locks the attendee.
    uniqueIndex("check_ins_active_attendee_date_unique")
      .on(t.attendeeId, t.eventDateId)
      .where(sql`${t.undoneAt} IS NULL AND ${t.eventDateId} IS NOT NULL`),
    uniqueIndex("check_ins_active_attendee_nodate_unique")
      .on(t.attendeeId)
      .where(sql`${t.undoneAt} IS NULL AND ${t.eventDateId} IS NULL`),
    index("check_ins_workspace_event_date_idx").on(
      t.workspaceId,
      t.eventId,
      t.eventDateId,
    ),
    index("check_ins_attendee_idx").on(t.attendeeId),
    index("check_ins_event_checked_in_idx").on(t.eventId, t.checkedInAt),
  ],
);

export type CheckIn = typeof checkIns.$inferSelect;
export type NewCheckIn = typeof checkIns.$inferInsert;
