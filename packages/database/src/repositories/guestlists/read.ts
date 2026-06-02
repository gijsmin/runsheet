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
import { events, guestlists } from "../../schema";
import type { DbClient } from "../../types";
import type { LargestEventGuestlistCount, ListGuestlistsFilter } from "./types";

/** Read-model queries for guestlists and guestlist capacity summaries. */
export const createGuestlistReadRepository = (db: DbClient) => ({
  findById: (id: string) =>
    db
      .select()
      .from(guestlists)
      .where(eq(guestlists.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  findByIds: (args: { ids: readonly string[] }) => {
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
  }) => {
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
  }) => {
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
  }) => {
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

  listForEvent: (args: { eventId: string; filter?: ListGuestlistsFilter }) => {
    const filters = [eq(guestlists.eventId, args.eventId)];
    if (!args.filter?.includeDeleted) {
      filters.push(isNull(guestlists.deletedAt));
    }
    if (args.filter?.status) {
      filters.push(eq(guestlists.status, args.filter.status));
    }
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
  }) => {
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

  countActiveForEvent: (eventId: string) =>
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
});
