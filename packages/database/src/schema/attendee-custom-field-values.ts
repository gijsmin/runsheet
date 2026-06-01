import {
  type AnyPgColumn,
  foreignKey,
  index,
  jsonb,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { attendees } from "./attendees";
import { customFields } from "./custom-fields";
import { events } from "./events";
import { users } from "./users";
import { workspaces } from "./workspaces";

/** Stored as jsonb to preserve the custom-field type information of the value. */
export type AttendeeCustomFieldValueData =
  | string
  | number
  | boolean
  | string[]
  | null;

export const attendeeCustomFieldValues = pgTable(
  "attendee_custom_field_values",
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
    customFieldId: uuid("custom_field_id").notNull(),
    value: jsonb("value").$type<AttendeeCustomFieldValueData>(),
    createdByUserId: uuid("created_by_user_id").references(
      (): AnyPgColumn => users.id,
      { onDelete: "set null" },
    ),
    updatedByUserId: uuid("updated_by_user_id").references(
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
    // Named explicitly because Drizzle's auto-generated FK name
    // (`attendee_custom_field_values_custom_field_id_custom_fields_id_fk`,
    // 64 chars) exceeds Postgres's 63-byte identifier limit and gets
    // silently truncated.
    foreignKey({
      name: "attendee_custom_field_values_custom_field_fk",
      columns: [t.customFieldId],
      foreignColumns: [customFields.id],
    }).onDelete("cascade"),
    uniqueIndex("attendee_custom_field_values_attendee_field_unique").on(
      t.attendeeId,
      t.customFieldId,
    ),
    index("attendee_custom_field_values_field_idx").on(t.customFieldId),
  ],
);

export type AttendeeCustomFieldValue =
  typeof attendeeCustomFieldValues.$inferSelect;
export type NewAttendeeCustomFieldValue =
  typeof attendeeCustomFieldValues.$inferInsert;
