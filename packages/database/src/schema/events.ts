import {
  type AnyPgColumn,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { eventStatusValues } from "../enums";
import { files } from "./files";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const eventStatusEnum = pgEnum("event_status", eventStatusValues);

export const events = pgTable(
  "events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references((): AnyPgColumn => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    imageFileId: uuid("image_file_id").references((): AnyPgColumn => files.id, {
      onDelete: "set null",
    }),
    description: text("description"),
    location: text("location"),
    timezone: text("timezone").notNull(),
    status: eventStatusEnum("status").notNull().default("draft"),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdBy: uuid("created_by").references((): AnyPgColumn => users.id, {
      onDelete: "set null",
    }),
    updatedBy: uuid("updated_by").references((): AnyPgColumn => users.id, {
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
    index("events_workspace_status_deleted_idx").on(
      t.workspaceId,
      t.status,
      t.deletedAt,
    ),
    index("events_workspace_deleted_idx").on(t.workspaceId, t.deletedAt),
    // Unique per workspace (events are not globally unique, unlike workspaces).
    uniqueIndex("events_workspace_slug_unique").on(t.workspaceId, t.slug),
  ],
);

export type Event = typeof events.$inferSelect;
export type NewEvent = typeof events.$inferInsert;
