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
} from "drizzle-orm/pg-core";
import { guestlistStatusValues } from "../enums";
import { events } from "./events";
import { templates } from "./templates";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const guestlistStatusEnum = pgEnum(
  "guestlist_status",
  guestlistStatusValues,
);

export const guestlists = pgTable(
  "guestlists",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references((): AnyPgColumn => workspaces.id, { onDelete: "cascade" }),
    eventId: uuid("event_id")
      .notNull()
      .references((): AnyPgColumn => events.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    codePrefix: text("code_prefix").notNull(),
    description: text("description"),
    color: text("color"),
    sortOrder: integer("sort_order").notNull().default(0),
    status: guestlistStatusEnum("status").notNull().default("active"),
    // Briefing template applied to this guestlist. `restrict` blocks deleting a
    // template while it is referenced (the resolver surfaces a friendly error
    // first); same-event/type/status validation lives in the resolver.
    briefingTemplateId: uuid("briefing_template_id").references(
      (): AnyPgColumn => templates.id,
      { onDelete: "restrict" },
    ),
    createdBy: uuid("created_by").references((): AnyPgColumn => users.id, {
      onDelete: "set null",
    }),
    updatedBy: uuid("updated_by").references((): AnyPgColumn => users.id, {
      onDelete: "set null",
    }),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("guestlists_event_slug_unique").on(t.eventId, t.slug),
    uniqueIndex("guestlists_event_code_prefix_unique").on(
      t.eventId,
      t.codePrefix,
    ),
    uniqueIndex("guestlists_event_name_ci_unique").on(
      t.eventId,
      sql`lower(${t.name})`,
    ),
    index("guestlists_event_status_deleted_idx").on(
      t.eventId,
      t.status,
      t.deletedAt,
    ),
    index("guestlists_event_sort_idx").on(t.eventId, t.sortOrder),
  ],
);

export type Guestlist = typeof guestlists.$inferSelect;
export type NewGuestlist = typeof guestlists.$inferInsert;
