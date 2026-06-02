import { and, asc, count, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { type Item, items } from "../../schema";
import type { DbClient } from "../../types";
import type { ListItemsFilter } from "./types";

/** Repository fragment for item read models and request-scoped batch queries. */
export const createItemsReadRepository = (db: DbClient) => ({
  /** Finds an item definition by id; returns null when missing. */
  findById: (id: string): Promise<Item | null> =>
    db
      .select()
      .from(items)
      .where(eq(items.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds item definitions by ids without filtering lifecycle state. */
  findByIds: (args: { ids: readonly string[] }): Promise<Item[]> => {
    if (args.ids.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(items)
      .where(inArray(items.id, [...args.ids]));
  },

  /** Finds an item definition by case-folded name within one event. */
  findByEventAndName: (args: {
    eventId: string;
    name: string;
    excludeItemId?: string;
  }): Promise<Item | null> => {
    const filters = [
      eq(items.eventId, args.eventId),
      sql`lower(${items.name}) = lower(${args.name})`,
    ];
    if (args.excludeItemId) filters.push(ne(items.id, args.excludeItemId));
    return db
      .select()
      .from(items)
      .where(and(...filters))
      .limit(1)
      .then(([row]) => row ?? null);
  },

  /** Lists item definitions for an event using status/deleted filters and deterministic order. */
  listForEvent: (args: {
    eventId: string;
    filter?: ListItemsFilter;
  }): Promise<Item[]> => {
    const filters = [eq(items.eventId, args.eventId)];
    if (!args.filter?.includeDeleted) filters.push(isNull(items.deletedAt));
    if (args.filter?.status) {
      filters.push(eq(items.status, args.filter.status));
    } else if (!args.filter?.includeArchived) {
      filters.push(eq(items.status, "active"));
    }
    return db
      .select()
      .from(items)
      .where(and(...filters))
      .orderBy(asc(items.sortOrder), asc(items.name), asc(items.id));
  },

  /** Lists item definitions for multiple events for request-scoped batching. */
  listByEventIds: (args: {
    eventIds: readonly string[];
    includeArchived?: boolean;
  }): Promise<Item[]> => {
    if (args.eventIds.length === 0) return Promise.resolve([]);
    const filters = [
      inArray(items.eventId, [...args.eventIds]),
      isNull(items.deletedAt),
    ];
    if (!args.includeArchived) filters.push(eq(items.status, "active"));
    return db
      .select()
      .from(items)
      .where(and(...filters))
      .orderBy(asc(items.sortOrder), asc(items.name), asc(items.id));
  },

  /** Counts active, non-deleted item definitions for an event. */
  countForEvent: (eventId: string): Promise<number> =>
    db
      .select({ value: count() })
      .from(items)
      .where(
        and(
          eq(items.eventId, eventId),
          eq(items.status, "active"),
          isNull(items.deletedAt),
        ),
      )
      .then(([row]) => Number(row?.value ?? 0)),
});
