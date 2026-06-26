import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  check,
  index,
  pgEnum,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { assignmentModeValues } from "../enums";
import { events } from "./events";
import { guestlists } from "./guestlists";
import { templates, templateTypeEnum } from "./templates";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const assignmentModeEnum = pgEnum(
  "assignment_mode",
  assignmentModeValues,
);

/**
 * Template assignments map a slot `(event, template_type, guestlist?, segment?)`
 * to a template (or a `disabled` opt-out). This is the only source of truth for
 * which template applies to a slot; `resolveTemplate` reads it with precedence
 * segment → guestlist → event-default.
 */
export const templateAssignments = pgTable(
  "template_assignments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references((): AnyPgColumn => workspaces.id, { onDelete: "cascade" }),
    eventId: uuid("event_id")
      .notNull()
      .references((): AnyPgColumn => events.id, { onDelete: "cascade" }),
    templateType: templateTypeEnum("template_type").notNull(),
    // null guestlist = event-level slot.
    guestlistId: uuid("guestlist_id").references(
      (): AnyPgColumn => guestlists.id,
      { onDelete: "cascade" },
    ),
    // Inert / reserved in 0038A: column only, no FK (the composite FK to
    // segments(guestlist_id, id) is added in 0038C). Unread by 0038A code.
    segmentId: uuid("segment_id"),
    // Opt-out: `disabled` = no template for this slot, do not fall through.
    mode: assignmentModeEnum("mode").notNull().default("use_template"),
    // `restrict` blocks deleting a template while an assignment references it
    // (matches guestlists/0031; the resolver/UI surface a friendly error first).
    templateId: uuid("template_id").references(
      (): AnyPgColumn => templates.id,
      {
        onDelete: "restrict",
      },
    ),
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
    // One row per slot, via three partial unique indexes (OQ-I).
    uniqueIndex("template_assignments_event_default_unique")
      .on(t.eventId, t.templateType)
      .where(sql`${t.guestlistId} IS NULL AND ${t.segmentId} IS NULL`),
    uniqueIndex("template_assignments_guestlist_unique")
      .on(t.eventId, t.templateType, t.guestlistId)
      .where(sql`${t.guestlistId} IS NOT NULL AND ${t.segmentId} IS NULL`),
    uniqueIndex("template_assignments_guestlist_segment_unique")
      .on(t.eventId, t.templateType, t.guestlistId, t.segmentId)
      .where(sql`${t.segmentId} IS NOT NULL`),
    // Lookup index backing batched slot resolution.
    index("template_assignments_lookup_idx").on(
      t.eventId,
      t.templateType,
      t.guestlistId,
      t.segmentId,
    ),
    // A segment slot must always carry a guestlist.
    check(
      "template_assignments_segment_requires_guestlist_check",
      sql`${t.segmentId} IS NULL OR ${t.guestlistId} IS NOT NULL`,
    ),
    // template_id present iff mode = use_template. The ::text cast avoids any
    // same-transaction enum-resolution hazard during constraint validation.
    check(
      "template_assignments_mode_template_check",
      sql`(${t.mode}::text = 'use_template') = (${t.templateId} IS NOT NULL)`,
    ),
  ],
);

export type TemplateAssignment = typeof templateAssignments.$inferSelect;
export type NewTemplateAssignment = typeof templateAssignments.$inferInsert;
