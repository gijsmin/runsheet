import { and, asc, count, eq, inArray, isNull, sql } from "drizzle-orm";
import type { TemplateStatus, TemplateType } from "../enums";
import { throwRepoInvariant } from "../errors";
import {
  guestlists,
  type NewTemplate,
  type Template,
  templateAssignments,
  templates,
} from "../schema";
import type { DbClient } from "../types";

/**
 * Column set for list reads: every `Template` column except the heavy `content`
 * (`TemplateDocument` jsonb) and `styleConfiguration` jsonb, which the list
 * screens and cheap field resolvers never read. The editor loads those lazily
 * through the by-id path (`findByIds`), which keeps the full row.
 */
const templateListColumns = {
  id: templates.id,
  workspaceId: templates.workspaceId,
  eventId: templates.eventId,
  type: templates.type,
  name: templates.name,
  description: templates.description,
  subject: templates.subject,
  status: templates.status,
  createdBy: templates.createdBy,
  updatedBy: templates.updatedBy,
  archivedAt: templates.archivedAt,
  deletedAt: templates.deletedAt,
  createdAt: templates.createdAt,
  updatedAt: templates.updatedAt,
} as const;

/** A `Template` row without the heavy `content`/`styleConfiguration` columns. */
export type TemplateListRow = Omit<Template, "content" | "styleConfiguration">;

export type CreateTemplateInput = Pick<
  NewTemplate,
  "workspaceId" | "eventId" | "type" | "name" | "content"
> &
  Partial<
    Pick<
      NewTemplate,
      | "description"
      | "subject"
      | "styleConfiguration"
      | "createdBy"
      | "updatedBy"
    >
  >;

export type UpdateTemplateInput = Partial<
  Pick<
    NewTemplate,
    | "type"
    | "name"
    | "description"
    | "subject"
    | "content"
    | "styleConfiguration"
    | "updatedBy"
  >
>;

export type ListTemplatesFilter = {
  type?: TemplateType;
  status?: TemplateStatus;
  includeDeleted?: boolean;
  includeArchived?: boolean;
};

export type TemplateReferenceCount = {
  templateId: string;
  count: number;
};

export type TemplatesRepository = ReturnType<typeof createTemplatesRepository>;

/** Repository factory for the `templates` table. */
export const createTemplatesRepository = (db: DbClient) => ({
  // --- writes ---

  create: (input: CreateTemplateInput) =>
    db
      .insert(templates)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "templates",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  update: (id: string, input: UpdateTemplateInput) => {
    const patch: Partial<NewTemplate> = { updatedAt: new Date() };
    if (input.type !== undefined) patch.type = input.type;
    if (input.name !== undefined) patch.name = input.name;
    if (input.description !== undefined) patch.description = input.description;
    if (input.subject !== undefined) patch.subject = input.subject;
    if (input.content !== undefined) patch.content = input.content;
    if (input.styleConfiguration !== undefined) {
      patch.styleConfiguration = input.styleConfiguration;
    }
    if (input.updatedBy !== undefined) patch.updatedBy = input.updatedBy;
    return db
      .update(templates)
      .set(patch)
      .where(eq(templates.id, id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "templates",
            "update",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  setStatus: (args: {
    id: string;
    status: "active" | "archived";
    archivedAt?: Date | null;
    updatedBy?: string | null;
  }) => {
    const patch: Partial<NewTemplate> = {
      status: args.status,
      updatedAt: new Date(),
    };
    if (args.archivedAt !== undefined) patch.archivedAt = args.archivedAt;
    if (args.updatedBy !== undefined) patch.updatedBy = args.updatedBy;
    return db
      .update(templates)
      .set(patch)
      .where(eq(templates.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "templates",
            "setStatus",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  softDelete: (args: { id: string; updatedBy?: string | null }) =>
    db
      .update(templates)
      .set({
        deletedAt: new Date(),
        updatedAt: new Date(),
        ...(args.updatedBy !== undefined ? { updatedBy: args.updatedBy } : {}),
      })
      .where(eq(templates.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "templates",
            "softDelete",
            "update returned no rows",
          );
        }
        return row;
      }),

  // --- reads ---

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
      .select(templateListColumns)
      .from(templates)
      .where(and(...filters))
      .orderBy(asc(templates.type), asc(templates.name), asc(templates.id));
  },

  listByEventIds: (args: {
    eventIds: readonly string[];
    includeArchived?: boolean;
  }): Promise<TemplateListRow[]> => {
    if (args.eventIds.length === 0) return Promise.resolve([]);
    const filters = [
      inArray(templates.eventId, [...args.eventIds]),
      isNull(templates.deletedAt),
    ];
    if (!args.includeArchived) filters.push(eq(templates.status, "active"));
    return db
      .select(templateListColumns)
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
