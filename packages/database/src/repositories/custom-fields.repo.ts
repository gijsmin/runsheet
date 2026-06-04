import { and, asc, count, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import type { CustomFieldStatus } from "../enums";
import { throwRepoInvariant } from "../errors";
import {
  type CustomField,
  type CustomFieldDefaultValue,
  type CustomFieldOption,
  customFields,
  type NewCustomField,
} from "../schema";
import type { DbClient } from "../types";

export type CreateCustomFieldInput = Pick<
  NewCustomField,
  | "workspaceId"
  | "eventId"
  | "guestlistId"
  | "label"
  | "key"
  | "type"
  | "sortOrder"
> &
  Partial<
    Pick<
      NewCustomField,
      | "required"
      | "sticky"
      | "description"
      | "options"
      | "defaultValue"
      | "portalEditable"
      | "activityAuditVisibility"
      | "createdByUserId"
      | "updatedByUserId"
    >
  >;

export type UpdateCustomFieldInput = Partial<
  Pick<
    NewCustomField,
    | "label"
    | "required"
    | "sticky"
    | "description"
    | "options"
    | "defaultValue"
    | "portalEditable"
    | "activityAuditVisibility"
    | "updatedByUserId"
  >
>;

export type ListCustomFieldsFilter = {
  status?: CustomFieldStatus;
  includeDeleted?: boolean;
};

export type CustomFieldsRepository = ReturnType<
  typeof createCustomFieldsRepository
>;

/** Repository factory for the `custom_fields` table. */
export const createCustomFieldsRepository = (db: DbClient) => ({
  create: (input: CreateCustomFieldInput): Promise<CustomField> =>
    db
      .insert(customFields)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "customFields",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  findById: (id: string): Promise<CustomField | null> =>
    db
      .select()
      .from(customFields)
      .where(eq(customFields.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  findByIds: (args: { ids: readonly string[] }): Promise<CustomField[]> => {
    if (args.ids.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(customFields)
      .where(inArray(customFields.id, [...args.ids]));
  },

  findByGuestlistAndKey: (args: {
    guestlistId: string;
    key: string;
    excludeCustomFieldId?: string;
  }): Promise<CustomField | null> => {
    const filters = [
      eq(customFields.guestlistId, args.guestlistId),
      eq(customFields.key, args.key),
    ];
    if (args.excludeCustomFieldId) {
      filters.push(ne(customFields.id, args.excludeCustomFieldId));
    }
    return db
      .select()
      .from(customFields)
      .where(and(...filters))
      .limit(1)
      .then(([row]) => row ?? null);
  },

  listForGuestlist: (args: {
    guestlistId: string;
    filter?: ListCustomFieldsFilter;
  }): Promise<CustomField[]> => {
    const filters = [eq(customFields.guestlistId, args.guestlistId)];
    if (!args.filter?.includeDeleted)
      filters.push(isNull(customFields.deletedAt));
    if (args.filter?.status) {
      filters.push(eq(customFields.status, args.filter.status));
    }
    return db
      .select()
      .from(customFields)
      .where(and(...filters))
      .orderBy(
        asc(customFields.sortOrder),
        asc(customFields.label),
        asc(customFields.id),
      );
  },

  listByGuestlistIds: (args: {
    guestlistIds: readonly string[];
    includeArchived?: boolean;
  }): Promise<CustomField[]> => {
    if (args.guestlistIds.length === 0) return Promise.resolve([]);
    const filters = [
      inArray(customFields.guestlistId, [...args.guestlistIds]),
      isNull(customFields.deletedAt),
    ];
    if (!args.includeArchived) filters.push(eq(customFields.status, "active"));
    return db
      .select()
      .from(customFields)
      .where(and(...filters))
      .orderBy(
        asc(customFields.sortOrder),
        asc(customFields.label),
        asc(customFields.id),
      );
  },

  nextSortOrderForGuestlist: (guestlistId: string): Promise<number> =>
    db
      .select({ value: count() })
      .from(customFields)
      .where(
        and(
          eq(customFields.guestlistId, guestlistId),
          isNull(customFields.deletedAt),
        ),
      )
      .then(([row]) => Number(row?.value ?? 0)),

  update: (id: string, input: UpdateCustomFieldInput): Promise<CustomField> => {
    const patch: Partial<NewCustomField> = { updatedAt: new Date() };
    if (input.label !== undefined) patch.label = input.label;
    if (input.required !== undefined) patch.required = input.required;
    if (input.sticky !== undefined) patch.sticky = input.sticky;
    if (input.description !== undefined) patch.description = input.description;
    if (input.options !== undefined) {
      patch.options = input.options as CustomFieldOption[] | null;
    }
    if (input.defaultValue !== undefined) {
      patch.defaultValue = input.defaultValue as CustomFieldDefaultValue;
    }
    if (input.portalEditable !== undefined) {
      patch.portalEditable = input.portalEditable;
    }
    if (input.activityAuditVisibility !== undefined) {
      patch.activityAuditVisibility = input.activityAuditVisibility;
    }
    if (input.updatedByUserId !== undefined) {
      patch.updatedByUserId = input.updatedByUserId;
    }
    return db
      .update(customFields)
      .set(patch)
      .where(eq(customFields.id, id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "customFields",
            "update",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  setStatus: (args: {
    id: string;
    status: CustomFieldStatus;
    archivedAt?: Date | null;
    updatedAt?: Date;
    updatedByUserId?: string | null;
  }): Promise<CustomField> => {
    const patch: Partial<NewCustomField> = {
      status: args.status,
      updatedAt: args.updatedAt ?? new Date(),
    };
    if (args.archivedAt !== undefined) patch.archivedAt = args.archivedAt;
    if (args.updatedByUserId !== undefined) {
      patch.updatedByUserId = args.updatedByUserId;
    }
    return db
      .update(customFields)
      .set(patch)
      .where(eq(customFields.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "customFields",
            "setStatus",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  listActiveSiblingsForReorder: (guestlistId: string): Promise<CustomField[]> =>
    db
      .select()
      .from(customFields)
      .where(
        and(
          eq(customFields.guestlistId, guestlistId),
          eq(customFields.status, "active"),
          isNull(customFields.deletedAt),
        ),
      )
      .orderBy(
        asc(customFields.sortOrder),
        asc(customFields.label),
        asc(customFields.id),
      ),

  reorder: async (args: {
    guestlistId: string;
    orderedIds: readonly string[];
    updatedByUserId?: string | null;
  }): Promise<CustomField[]> => {
    const rows: CustomField[] = [];
    for (let index = 0; index < args.orderedIds.length; index++) {
      const [row] = await db
        .update(customFields)
        .set({
          sortOrder: index,
          updatedAt: new Date(),
          ...(args.updatedByUserId !== undefined
            ? { updatedByUserId: args.updatedByUserId }
            : {}),
        })
        .where(
          and(
            eq(customFields.id, args.orderedIds[index] ?? ""),
            eq(customFields.guestlistId, args.guestlistId),
          ),
        )
        .returning();
      if (!row) {
        return throwRepoInvariant(
          "customFields",
          "reorder",
          "update returned no rows",
        );
      }
      rows.push(row);
    }
    return rows;
  },

  lockGuestlistCustomFields: async (guestlistId: string): Promise<void> => {
    await db.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${guestlistId}, 1::bigint))`,
    );
  },
});
