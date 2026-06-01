import { and, asc, eq, inArray, isNull, ne, or, sql } from "drizzle-orm";
import type { PartnerStatus, PartnerType } from "../enums";
import { throwRepoInvariant } from "../errors";
import { type NewPartner, type Partner, partners } from "../schema";
import type { DbClient } from "../types";

export type CreatePartnerInput = Pick<
  NewPartner,
  "workspaceId" | "name" | "type"
> &
  Partial<
    Pick<
      NewPartner,
      | "status"
      | "website"
      | "emailDomain"
      | "phone"
      | "notes"
      | "createdByUserId"
      | "updatedByUserId"
    >
  >;

export type UpdatePartnerInput = Partial<
  Pick<
    NewPartner,
    | "name"
    | "type"
    | "website"
    | "emailDomain"
    | "phone"
    | "notes"
    | "updatedByUserId"
  >
>;

export type ListPartnersFilter = {
  status?: PartnerStatus;
  type?: PartnerType;
  search?: string;
  includeArchived?: boolean;
  includeDeleted?: boolean;
};

export type PartnersRepository = ReturnType<typeof createPartnersRepository>;

/** Repository factory for the `partners` table. */
export const createPartnersRepository = (db: DbClient) => ({
  create: (input: CreatePartnerInput): Promise<Partner> =>
    db
      .insert(partners)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "partners",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  findById: (id: string): Promise<Partner | null> =>
    db
      .select()
      .from(partners)
      .where(eq(partners.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  findByIds: (args: { ids: readonly string[] }): Promise<Partner[]> => {
    if (args.ids.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(partners)
      .where(inArray(partners.id, [...args.ids]));
  },

  /** Case-folded name lookup within a workspace (matches the unique name index). */
  findByWorkspaceAndNameCI: (args: {
    workspaceId: string;
    name: string;
    excludePartnerId?: string;
  }): Promise<Partner | null> => {
    const filters = [
      eq(partners.workspaceId, args.workspaceId),
      sql`lower(${partners.name}) = lower(${args.name})`,
    ];
    if (args.excludePartnerId) {
      filters.push(ne(partners.id, args.excludePartnerId));
    }
    return db
      .select()
      .from(partners)
      .where(and(...filters))
      .limit(1)
      .then(([row]) => row ?? null);
  },

  /**
   * Lists a workspace's partners. Excludes soft-deleted rows by default and
   * hides archived rows unless `status`/`includeArchived` requests them.
   * `search` matches partner name or email domain (case-insensitive).
   */
  listByWorkspace: (args: {
    workspaceId: string;
    filter?: ListPartnersFilter;
  }): Promise<Partner[]> => {
    const filters = [eq(partners.workspaceId, args.workspaceId)];
    if (!args.filter?.includeDeleted) filters.push(isNull(partners.deletedAt));
    if (args.filter?.status) {
      filters.push(eq(partners.status, args.filter.status));
    } else if (!args.filter?.includeArchived) {
      filters.push(eq(partners.status, "active"));
    }
    if (args.filter?.type) filters.push(eq(partners.type, args.filter.type));
    const search = args.filter?.search?.trim();
    if (search) {
      const pattern = `%${search}%`;
      const searchClause = or(
        sql`${partners.name} ilike ${pattern}`,
        sql`${partners.emailDomain} ilike ${pattern}`,
      );
      if (searchClause) filters.push(searchClause);
    }
    return db
      .select()
      .from(partners)
      .where(and(...filters))
      .orderBy(asc(partners.name), asc(partners.id));
  },

  update: (id: string, input: UpdatePartnerInput): Promise<Partner> => {
    const patch: Partial<NewPartner> = { updatedAt: new Date() };
    if (input.name !== undefined) patch.name = input.name;
    if (input.type !== undefined) patch.type = input.type;
    if (input.website !== undefined) patch.website = input.website;
    if (input.emailDomain !== undefined) patch.emailDomain = input.emailDomain;
    if (input.phone !== undefined) patch.phone = input.phone;
    if (input.notes !== undefined) patch.notes = input.notes;
    if (input.updatedByUserId !== undefined) {
      patch.updatedByUserId = input.updatedByUserId;
    }
    return db
      .update(partners)
      .set(patch)
      .where(eq(partners.id, id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "partners",
            "update",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  setStatus: (args: {
    id: string;
    status: PartnerStatus;
    archivedAt?: Date | null;
    updatedAt?: Date;
    updatedByUserId?: string | null;
  }): Promise<Partner> => {
    const patch: Partial<NewPartner> = {
      status: args.status,
      updatedAt: args.updatedAt ?? new Date(),
    };
    if (args.archivedAt !== undefined) patch.archivedAt = args.archivedAt;
    if (args.updatedByUserId !== undefined) {
      patch.updatedByUserId = args.updatedByUserId;
    }
    return db
      .update(partners)
      .set(patch)
      .where(eq(partners.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "partners",
            "setStatus",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  transitionStatus: (args: {
    id: string;
    fromStatus: PartnerStatus;
    toStatus: PartnerStatus;
    archivedAt?: Date | null;
    updatedAt?: Date;
    updatedByUserId?: string | null;
  }): Promise<Partner | null> => {
    const patch: Partial<NewPartner> = {
      status: args.toStatus,
      updatedAt: args.updatedAt ?? new Date(),
    };
    if (args.archivedAt !== undefined) patch.archivedAt = args.archivedAt;
    if (args.updatedByUserId !== undefined) {
      patch.updatedByUserId = args.updatedByUserId;
    }
    return db
      .update(partners)
      .set(patch)
      .where(
        and(eq(partners.id, args.id), eq(partners.status, args.fromStatus)),
      )
      .returning()
      .then(([row]) => row ?? null);
  },
});
