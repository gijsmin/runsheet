import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  isNull,
  ne,
  sql,
} from "drizzle-orm";
import type { GuestlistStatus } from "../enums";
import { throwRepoInvariant } from "../errors";
import {
  events,
  type Guestlist,
  guestlists,
  type NewGuestlist,
} from "../schema";
import type { DbClient } from "../types";

export type CreateGuestlistInput = Pick<
  NewGuestlist,
  "workspaceId" | "eventId" | "name" | "slug" | "codePrefix" | "sortOrder"
> &
  Partial<
    Pick<
      NewGuestlist,
      | "description"
      | "color"
      | "briefingTemplateId"
      | "createdByUserId"
      | "updatedByUserId"
    >
  >;

export type UpdateGuestlistInput = Partial<
  Pick<
    NewGuestlist,
    "name" | "slug" | "codePrefix" | "description" | "color" | "updatedByUserId"
  >
>;

export type ListGuestlistsFilter = {
  status?: GuestlistStatus;
  includeDeleted?: boolean;
};

export type LargestEventGuestlistCount = {
  eventId: string | null;
  eventName: string | null;
  count: number;
};

export type GuestlistsRepository = ReturnType<
  typeof createGuestlistsRepository
>;

/** Repository factory for the `guestlists` table. */
export const createGuestlistsRepository = (db: DbClient) => ({
  create: (input: CreateGuestlistInput): Promise<Guestlist> =>
    db
      .insert(guestlists)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "guestlists",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  createIfSlugAvailable: (
    input: CreateGuestlistInput,
  ): Promise<Guestlist | null> =>
    db
      .insert(guestlists)
      .values(input)
      .onConflictDoNothing({ target: [guestlists.eventId, guestlists.slug] })
      .returning()
      .then(([row]) => row ?? null),

  findById: (id: string): Promise<Guestlist | null> =>
    db
      .select()
      .from(guestlists)
      .where(eq(guestlists.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  findByIds: (args: { ids: readonly string[] }): Promise<Guestlist[]> => {
    if (args.ids.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(guestlists)
      .where(inArray(guestlists.id, [...args.ids]));
  },

  findByEventAndSlug: (args: {
    eventId: string;
    slug: string;
    excludeGuestlistId?: string;
  }): Promise<Guestlist | null> => {
    const filters = [
      eq(guestlists.eventId, args.eventId),
      eq(guestlists.slug, args.slug),
    ];
    if (args.excludeGuestlistId) {
      filters.push(ne(guestlists.id, args.excludeGuestlistId));
    }
    return db
      .select()
      .from(guestlists)
      .where(and(...filters))
      .limit(1)
      .then(([row]) => row ?? null);
  },

  findByEventAndName: (args: {
    eventId: string;
    name: string;
    excludeGuestlistId?: string;
  }): Promise<Guestlist | null> => {
    const filters = [
      eq(guestlists.eventId, args.eventId),
      sql`lower(${guestlists.name}) = lower(${args.name})`,
    ];
    if (args.excludeGuestlistId) {
      filters.push(ne(guestlists.id, args.excludeGuestlistId));
    }
    return db
      .select()
      .from(guestlists)
      .where(and(...filters))
      .limit(1)
      .then(([row]) => row ?? null);
  },

  existsByEventAndCodePrefix: (args: {
    eventId: string;
    codePrefix: string;
    excludeGuestlistId?: string;
  }): Promise<boolean> => {
    const filters = [
      eq(guestlists.eventId, args.eventId),
      eq(guestlists.codePrefix, args.codePrefix),
    ];
    if (args.excludeGuestlistId) {
      filters.push(ne(guestlists.id, args.excludeGuestlistId));
    }
    return db
      .select({ value: count() })
      .from(guestlists)
      .where(and(...filters))
      .then(([row]) => Number(row?.value ?? 0) > 0);
  },

  listForEvent: (args: {
    eventId: string;
    filter?: ListGuestlistsFilter;
  }): Promise<Guestlist[]> => {
    const filters = [eq(guestlists.eventId, args.eventId)];
    if (!args.filter?.includeDeleted)
      filters.push(isNull(guestlists.deletedAt));
    if (args.filter?.status)
      filters.push(eq(guestlists.status, args.filter.status));
    return db
      .select()
      .from(guestlists)
      .where(and(...filters))
      .orderBy(
        asc(guestlists.sortOrder),
        asc(guestlists.name),
        asc(guestlists.id),
      );
  },

  listByEventIds: (args: {
    eventIds: readonly string[];
    includeArchived?: boolean;
  }): Promise<Guestlist[]> => {
    if (args.eventIds.length === 0) return Promise.resolve([]);
    const filters = [
      inArray(guestlists.eventId, [...args.eventIds]),
      isNull(guestlists.deletedAt),
    ];
    if (!args.includeArchived) filters.push(eq(guestlists.status, "active"));
    return db
      .select()
      .from(guestlists)
      .where(and(...filters))
      .orderBy(
        asc(guestlists.sortOrder),
        asc(guestlists.name),
        asc(guestlists.id),
      );
  },

  countActiveForEvent: (eventId: string): Promise<number> =>
    db
      .select({ value: count() })
      .from(guestlists)
      .where(
        and(
          eq(guestlists.eventId, eventId),
          eq(guestlists.status, "active"),
          isNull(guestlists.deletedAt),
        ),
      )
      .then(([row]) => Number(row?.value ?? 0)),

  countLargestActiveForWorkspace: async (
    workspaceId: string,
  ): Promise<LargestEventGuestlistCount> => {
    const [row] = await db
      .select({
        eventId: events.id,
        eventName: events.name,
        value: count(guestlists.id),
      })
      .from(events)
      .leftJoin(
        guestlists,
        and(
          eq(guestlists.eventId, events.id),
          eq(guestlists.status, "active"),
          isNull(guestlists.deletedAt),
        ),
      )
      .where(
        and(
          eq(events.workspaceId, workspaceId),
          isNull(events.deletedAt),
          ne(events.status, "archived"),
        ),
      )
      .groupBy(events.id, events.name)
      .orderBy(desc(count(guestlists.id)), asc(events.name))
      .limit(1);

    return {
      eventId: row?.eventId ?? null,
      eventName: row?.eventName ?? null,
      count: Number(row?.value ?? 0),
    };
  },

  nextSortOrderForEvent: (eventId: string): Promise<number> =>
    db
      .select({ value: count() })
      .from(guestlists)
      .where(and(eq(guestlists.eventId, eventId), isNull(guestlists.deletedAt)))
      .then(([row]) => Number(row?.value ?? 0)),

  update: (id: string, input: UpdateGuestlistInput): Promise<Guestlist> => {
    const patch: Partial<NewGuestlist> = { updatedAt: new Date() };
    if (input.name !== undefined) patch.name = input.name;
    if (input.slug !== undefined) patch.slug = input.slug;
    if (input.codePrefix !== undefined) patch.codePrefix = input.codePrefix;
    if (input.description !== undefined) patch.description = input.description;
    if (input.color !== undefined) patch.color = input.color;
    if (input.updatedByUserId !== undefined) {
      patch.updatedByUserId = input.updatedByUserId;
    }
    return db
      .update(guestlists)
      .set(patch)
      .where(eq(guestlists.id, id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "guestlists",
            "update",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  setStatus: (args: {
    id: string;
    status: GuestlistStatus;
    archivedAt?: Date | null;
    updatedAt?: Date;
    updatedByUserId?: string | null;
  }): Promise<Guestlist> => {
    const patch: Partial<NewGuestlist> = {
      status: args.status,
      updatedAt: args.updatedAt ?? new Date(),
    };
    if (args.archivedAt !== undefined) patch.archivedAt = args.archivedAt;
    if (args.updatedByUserId !== undefined) {
      patch.updatedByUserId = args.updatedByUserId;
    }
    return db
      .update(guestlists)
      .set(patch)
      .where(eq(guestlists.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "guestlists",
            "setStatus",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  listActiveSiblingsForReorder: (eventId: string): Promise<Guestlist[]> =>
    db
      .select()
      .from(guestlists)
      .where(
        and(
          eq(guestlists.eventId, eventId),
          eq(guestlists.status, "active"),
          isNull(guestlists.deletedAt),
        ),
      )
      .orderBy(
        asc(guestlists.sortOrder),
        asc(guestlists.name),
        asc(guestlists.id),
      ),

  reorder: async (args: {
    eventId: string;
    orderedIds: readonly string[];
    updatedByUserId?: string | null;
  }): Promise<Guestlist[]> => {
    const rows: Guestlist[] = [];
    for (let index = 0; index < args.orderedIds.length; index++) {
      const [row] = await db
        .update(guestlists)
        .set({
          sortOrder: index,
          updatedAt: new Date(),
          ...(args.updatedByUserId !== undefined
            ? { updatedByUserId: args.updatedByUserId }
            : {}),
        })
        .where(
          and(
            eq(guestlists.id, args.orderedIds[index] ?? ""),
            eq(guestlists.eventId, args.eventId),
          ),
        )
        .returning();
      if (!row) {
        return throwRepoInvariant(
          "guestlists",
          "reorder",
          "update returned no rows",
        );
      }
      rows.push(row);
    }
    return rows;
  },

  lockEventGuestlists: async (eventId: string): Promise<void> => {
    await db.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${eventId}, 0::bigint))`,
    );
  },
});
