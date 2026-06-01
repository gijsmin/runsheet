import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  check,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { attendees } from "./attendees";
import { events } from "./events";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const relatedAttendees = pgTable(
  "related_attendees",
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
    relatedAttendeeId: uuid("related_attendee_id")
      .notNull()
      .references((): AnyPgColumn => attendees.id, { onDelete: "cascade" }),
    relationType: text("relation_type"),
    createdByUserId: uuid("created_by_user_id").references(
      (): AnyPgColumn => users.id,
      { onDelete: "set null" },
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("related_attendees_pair_unique").on(
      t.attendeeId,
      t.relatedAttendeeId,
    ),
    check(
      "related_attendees_not_self_check",
      sql`${t.attendeeId} <> ${t.relatedAttendeeId}`,
    ),
  ],
);

export type RelatedAttendee = typeof relatedAttendees.$inferSelect;
export type NewRelatedAttendee = typeof relatedAttendees.$inferInsert;
