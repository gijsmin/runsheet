import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { events } from "./events";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const eventDates = pgTable(
  "event_dates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    name: text("name"),
    isShowDay: boolean("is_show_day").notNull().default(false),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    updatedBy: uuid("updated_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("event_dates_event_starts_name_idx").on(
      t.eventId,
      t.startsAt,
      t.name,
    ),
    index("event_dates_workspace_event_idx").on(t.workspaceId, t.eventId),
    check("event_dates_window_check", sql`${t.endsAt} > ${t.startsAt}`),
  ],
);

export type EventDate = typeof eventDates.$inferSelect;
export type NewEventDate = typeof eventDates.$inferInsert;
