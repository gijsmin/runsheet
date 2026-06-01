import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import type { PartnerContactStatus } from "../enums";
import { throwRepoInvariant } from "../errors";
import {
  type NewPartnerContact,
  type PartnerContact,
  partnerContacts,
  partners,
} from "../schema";
import type { DbClient } from "../types";

// `workspaceId` is intentionally absent: it is derived from the partner inside
// `create`, never accepted from caller input.
export type CreatePartnerContactInput = Pick<
  NewPartnerContact,
  "partnerId" | "firstName"
> &
  Partial<
    Pick<
      NewPartnerContact,
      | "lastName"
      | "email"
      | "phone"
      | "role"
      | "notes"
      | "isPrimary"
      | "createdByUserId"
      | "updatedByUserId"
    >
  >;

export type UpdatePartnerContactInput = Partial<
  Pick<
    NewPartnerContact,
    | "firstName"
    | "lastName"
    | "email"
    | "phone"
    | "role"
    | "notes"
    | "updatedByUserId"
  >
>;

export type PartnerContactsRepository = ReturnType<
  typeof createPartnerContactsRepository
>;

// Primary first, then active before archived, then name — for the contacts list
// and the DataLoader batch.
const CONTACT_ORDER = [
  desc(partnerContacts.isPrimary),
  sql`case when ${partnerContacts.status} = 'archived' then 1 else 0 end`,
  asc(partnerContacts.firstName),
  asc(partnerContacts.lastName),
  asc(partnerContacts.id),
];

/** Repository factory for the `partner_contacts` table. */
export const createPartnerContactsRepository = (db: DbClient) => ({
  /** Inserts a contact, deriving `workspace_id` from the owning partner. */
  create: async (input: CreatePartnerContactInput): Promise<PartnerContact> => {
    const [partner] = await db
      .select({ workspaceId: partners.workspaceId })
      .from(partners)
      .where(eq(partners.id, input.partnerId))
      .limit(1);
    if (!partner) {
      return throwRepoInvariant(
        "partnerContacts",
        "create",
        "partner not found for contact",
      );
    }
    const [row] = await db
      .insert(partnerContacts)
      .values({ ...input, workspaceId: partner.workspaceId })
      .returning();
    if (!row) {
      return throwRepoInvariant(
        "partnerContacts",
        "create",
        "insert returned no rows",
      );
    }
    return row;
  },

  findById: (id: string): Promise<PartnerContact | null> =>
    db
      .select()
      .from(partnerContacts)
      .where(eq(partnerContacts.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  findByIds: (args: { ids: readonly string[] }): Promise<PartnerContact[]> => {
    if (args.ids.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(partnerContacts)
      .where(inArray(partnerContacts.id, [...args.ids]));
  },

  /** All non-deleted contacts (active + archived) for one partner, ordered. */
  listByPartnerId: (partnerId: string): Promise<PartnerContact[]> =>
    db
      .select()
      .from(partnerContacts)
      .where(
        and(
          eq(partnerContacts.partnerId, partnerId),
          isNull(partnerContacts.deletedAt),
        ),
      )
      .orderBy(...CONTACT_ORDER),

  /** DataLoader batch: all non-deleted contacts for the given partners. */
  listByPartnerIds: (args: {
    partnerIds: readonly string[];
  }): Promise<PartnerContact[]> => {
    if (args.partnerIds.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(partnerContacts)
      .where(
        and(
          inArray(partnerContacts.partnerId, [...args.partnerIds]),
          isNull(partnerContacts.deletedAt),
        ),
      )
      .orderBy(...CONTACT_ORDER);
  },

  update: (
    id: string,
    input: UpdatePartnerContactInput,
  ): Promise<PartnerContact> => {
    const patch: Partial<NewPartnerContact> = { updatedAt: new Date() };
    if (input.firstName !== undefined) patch.firstName = input.firstName;
    if (input.lastName !== undefined) patch.lastName = input.lastName;
    if (input.email !== undefined) patch.email = input.email;
    if (input.phone !== undefined) patch.phone = input.phone;
    if (input.role !== undefined) patch.role = input.role;
    if (input.notes !== undefined) patch.notes = input.notes;
    if (input.updatedByUserId !== undefined) {
      patch.updatedByUserId = input.updatedByUserId;
    }
    return db
      .update(partnerContacts)
      .set(patch)
      .where(eq(partnerContacts.id, id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "partnerContacts",
            "update",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  setStatus: (args: {
    id: string;
    status: PartnerContactStatus;
    archivedAt?: Date | null;
    isPrimary?: boolean;
    updatedAt?: Date;
    updatedByUserId?: string | null;
  }): Promise<PartnerContact> => {
    const patch: Partial<NewPartnerContact> = {
      status: args.status,
      updatedAt: args.updatedAt ?? new Date(),
    };
    if (args.archivedAt !== undefined) patch.archivedAt = args.archivedAt;
    if (args.isPrimary !== undefined) patch.isPrimary = args.isPrimary;
    if (args.updatedByUserId !== undefined) {
      patch.updatedByUserId = args.updatedByUserId;
    }
    return db
      .update(partnerContacts)
      .set(patch)
      .where(eq(partnerContacts.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "partnerContacts",
            "setStatus",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  transitionStatus: (args: {
    id: string;
    fromStatus: PartnerContactStatus;
    toStatus: PartnerContactStatus;
    archivedAt?: Date | null;
    isPrimary?: boolean;
    updatedAt?: Date;
    updatedByUserId?: string | null;
  }): Promise<PartnerContact | null> => {
    const patch: Partial<NewPartnerContact> = {
      status: args.toStatus,
      updatedAt: args.updatedAt ?? new Date(),
    };
    if (args.archivedAt !== undefined) patch.archivedAt = args.archivedAt;
    if (args.isPrimary !== undefined) patch.isPrimary = args.isPrimary;
    if (args.updatedByUserId !== undefined) {
      patch.updatedByUserId = args.updatedByUserId;
    }
    return db
      .update(partnerContacts)
      .set(patch)
      .where(
        and(
          eq(partnerContacts.id, args.id),
          eq(partnerContacts.status, args.fromStatus),
        ),
      )
      .returning()
      .then(([row]) => row ?? null);
  },

  /** Sets one contact primary (caller clears the previous primary first). */
  setPrimary: (args: {
    id: string;
    updatedByUserId?: string | null;
  }): Promise<PartnerContact> => {
    const patch: Partial<NewPartnerContact> = {
      isPrimary: true,
      updatedAt: new Date(),
    };
    if (args.updatedByUserId !== undefined) {
      patch.updatedByUserId = args.updatedByUserId;
    }
    return db
      .update(partnerContacts)
      .set(patch)
      .where(eq(partnerContacts.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "partnerContacts",
            "setPrimary",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  /** Sets one contact's primary flag directly. */
  setPrimaryValue: (args: {
    id: string;
    isPrimary: boolean;
    updatedByUserId?: string | null;
  }): Promise<PartnerContact> => {
    const patch: Partial<NewPartnerContact> = {
      isPrimary: args.isPrimary,
      updatedAt: new Date(),
    };
    if (args.updatedByUserId !== undefined) {
      patch.updatedByUserId = args.updatedByUserId;
    }
    return db
      .update(partnerContacts)
      .set(patch)
      .where(eq(partnerContacts.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "partnerContacts",
            "setPrimaryValue",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  /** Clears `is_primary` on every primary-flagged contact of a partner. */
  clearPrimaryForPartner: async (args: {
    partnerId: string;
    updatedByUserId?: string | null;
  }): Promise<void> => {
    const patch: Partial<NewPartnerContact> = {
      isPrimary: false,
      updatedAt: new Date(),
    };
    if (args.updatedByUserId !== undefined) {
      patch.updatedByUserId = args.updatedByUserId;
    }
    await db
      .update(partnerContacts)
      .set(patch)
      .where(
        and(
          eq(partnerContacts.partnerId, args.partnerId),
          eq(partnerContacts.isPrimary, true),
        ),
      );
  },
});
