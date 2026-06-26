import { and, asc, count, eq, inArray, isNull, sql } from "drizzle-orm";
import type { TemplateType } from "../../enums";
import { guestlists, templateAssignments, templates } from "../../schema";
import type { DbClient } from "../../types";
import type { ListTemplatesFilter, TemplateReferenceCount } from "./types";

/** Read-model queries for templates and their guestlist references. */
export const createTemplatesReadRepository = (db: DbClient) => ({
  findById: (id: string) =>
    db
      .select()
      .from(templates)
      .where(eq(templates.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  findByIds: (args: { ids: readonly string[] }) => {
    if (args.ids.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(templates)
      .where(inArray(templates.id, [...args.ids]));
  },

  findByEventTypeAndName: (args: {
    eventId: string;
    type: TemplateType;
    name: string;
    excludeTemplateId?: string;
  }) => {
    const filters = [
      eq(templates.eventId, args.eventId),
      eq(templates.type, args.type),
      sql`lower(${templates.name}) = lower(${args.name})`,
      isNull(templates.deletedAt),
    ];
    if (args.excludeTemplateId) {
      filters.push(sql`${templates.id} <> ${args.excludeTemplateId}`);
    }
    return db
      .select()
      .from(templates)
      .where(and(...filters))
      .limit(1)
      .then(([row]) => row ?? null);
  },

  listForEvent: (args: { eventId: string; filter?: ListTemplatesFilter }) => {
    const filters = [eq(templates.eventId, args.eventId)];
    if (!args.filter?.includeDeleted) {
      filters.push(isNull(templates.deletedAt));
    }
    if (args.filter?.type) {
      filters.push(eq(templates.type, args.filter.type));
    }
    if (args.filter?.status) {
      filters.push(eq(templates.status, args.filter.status));
    } else if (!args.filter?.includeArchived) {
      filters.push(eq(templates.status, "active"));
    }
    return db
      .select()
      .from(templates)
      .where(and(...filters))
      .orderBy(asc(templates.type), asc(templates.name), asc(templates.id));
  },

  listByEventIds: (args: {
    eventIds: readonly string[];
    includeArchived?: boolean;
  }) => {
    if (args.eventIds.length === 0) return Promise.resolve([]);
    const filters = [
      inArray(templates.eventId, [...args.eventIds]),
      isNull(templates.deletedAt),
    ];
    if (!args.includeArchived) filters.push(eq(templates.status, "active"));
    return db
      .select()
      .from(templates)
      .where(and(...filters))
      .orderBy(asc(templates.type), asc(templates.name), asc(templates.id));
  },

  /**
   * Non-deleted guestlists whose briefing slot uses this template, via
   * `template_assignments` (the legacy guestlist briefing-template column was
   * removed in 0038A).
   */
  findReferencingGuestlists: (templateId: string) =>
    db
      .select({ guestlist: guestlists })
      .from(templateAssignments)
      .innerJoin(guestlists, eq(guestlists.id, templateAssignments.guestlistId))
      .where(
        and(
          eq(templateAssignments.templateId, templateId),
          isNull(templateAssignments.segmentId),
          isNull(guestlists.deletedAt),
        ),
      )
      .then((rows) => rows.map((row) => row.guestlist)),

  countReferencingGuestlists: (templateId: string) =>
    db
      .select({ value: count() })
      .from(templateAssignments)
      .innerJoin(guestlists, eq(guestlists.id, templateAssignments.guestlistId))
      .where(
        and(
          eq(templateAssignments.templateId, templateId),
          isNull(templateAssignments.segmentId),
          isNull(guestlists.deletedAt),
        ),
      )
      .then(([row]) => Number(row?.value ?? 0)),

  /** Batched reference counts for a set of templates (backs a DataLoader). */
  countReferencingGuestlistsByIds: (args: {
    templateIds: readonly string[];
  }): Promise<TemplateReferenceCount[]> => {
    if (args.templateIds.length === 0) return Promise.resolve([]);
    return db
      .select({
        templateId: templateAssignments.templateId,
        value: count(),
      })
      .from(templateAssignments)
      .innerJoin(guestlists, eq(guestlists.id, templateAssignments.guestlistId))
      .where(
        and(
          inArray(templateAssignments.templateId, [...args.templateIds]),
          isNull(templateAssignments.segmentId),
          isNull(guestlists.deletedAt),
        ),
      )
      .groupBy(templateAssignments.templateId)
      .then((rows) =>
        rows.flatMap((row) =>
          row.templateId
            ? [{ templateId: row.templateId, count: Number(row.value) }]
            : [],
        ),
      );
  },
});
