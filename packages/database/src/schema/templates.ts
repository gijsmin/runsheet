import type {
  TemplateDocument,
  TemplateStyleConfiguration,
} from "@runsheet/validation";
import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { templateStatusValues, templateTypeValues } from "../enums";
import { events } from "./events";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const templateTypeEnum = pgEnum("template_type", templateTypeValues);
export const templateStatusEnum = pgEnum(
  "template_status",
  templateStatusValues,
);

export const templates = pgTable(
  "templates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references((): AnyPgColumn => workspaces.id, { onDelete: "cascade" }),
    eventId: uuid("event_id")
      .notNull()
      .references((): AnyPgColumn => events.id, { onDelete: "cascade" }),
    type: templateTypeEnum("type").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    // Email subject — set only for email template types (attendee_email /
    // order_email); null for page/portal types. Nullable; no backfill.
    subject: text("subject"),
    // Structured `TemplateDocument` (not raw Tiptap JSON); validated server-side.
    content: jsonb("content").$type<TemplateDocument>().notNull(),
    // Simple global style configuration; null until the author sets one.
    styleConfiguration: jsonb(
      "style_configuration",
    ).$type<TemplateStyleConfiguration>(),
    status: templateStatusEnum("status").notNull().default("active"),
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
    uniqueIndex("templates_event_type_name_ci_unique").on(
      t.eventId,
      t.type,
      sql`lower(${t.name})`,
    ),
    index("templates_event_type_status_deleted_idx").on(
      t.eventId,
      t.type,
      t.status,
      t.deletedAt,
    ),
  ],
);

export type Template = typeof templates.$inferSelect;
export type NewTemplate = typeof templates.$inferInsert;
