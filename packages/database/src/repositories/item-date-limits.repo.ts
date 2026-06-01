import { and, asc, eq, inArray } from "drizzle-orm";
import { eventDates } from "../schema/event-dates";
import {
  type ItemDateLimit,
  itemDateLimits,
  type NewItemDateLimit,
} from "../schema/item-date-limits";
import type { DbClient } from "../types";

export type CreateItemDateLimitInput = Pick<
  NewItemDateLimit,
  "workspaceId" | "itemId" | "eventDateId" | "limit"
>;

export type PerDateLimitInput = {
  eventDateId: string;
  limit: number;
};

export type ItemDateLimitSummary = {
  eventDateId: string;
  limit: number;
};

export type ItemDateLimitsRepository = ReturnType<
  typeof createItemDateLimitsRepository
>;

/** Repository factory for the `item_date_limits` table. */
export const createItemDateLimitsRepository = (db: DbClient) => ({
  /** Deletes all per-date limit rows for an item. */
  removeByItem: async (itemId: string): Promise<void> => {
    await db.delete(itemDateLimits).where(eq(itemDateLimits.itemId, itemId));
  },

  /** Replaces all per-date limit rows for an item; rows with `limit <= 0` are dropped before insert. */
  replaceForItem: async (args: {
    workspaceId: string;
    itemId: string;
    limits: readonly PerDateLimitInput[];
  }): Promise<ItemDateLimit[]> => {
    await db
      .delete(itemDateLimits)
      .where(eq(itemDateLimits.itemId, args.itemId));
    const positive = args.limits.filter((row) => row.limit > 0);
    if (positive.length === 0) return [];
    return db
      .insert(itemDateLimits)
      .values(
        positive.map((row) => ({
          workspaceId: args.workspaceId,
          itemId: args.itemId,
          eventDateId: row.eventDateId,
          limit: row.limit,
        })),
      )
      .returning();
  },

  /** Deletes per-date limit rows for an item whose event-date is not in the given allowed set. */
  removeByItemForEventDatesNotIn: async (args: {
    itemId: string;
    keepEventDateIds: readonly string[];
  }): Promise<void> => {
    if (args.keepEventDateIds.length === 0) {
      await db
        .delete(itemDateLimits)
        .where(eq(itemDateLimits.itemId, args.itemId));
      return;
    }
    const existing = await db
      .select({ eventDateId: itemDateLimits.eventDateId })
      .from(itemDateLimits)
      .where(eq(itemDateLimits.itemId, args.itemId));
    const keep = new Set(args.keepEventDateIds);
    const stale = existing
      .map((row) => row.eventDateId)
      .filter((id) => !keep.has(id));
    if (stale.length === 0) return;
    await db
      .delete(itemDateLimits)
      .where(
        and(
          eq(itemDateLimits.itemId, args.itemId),
          inArray(itemDateLimits.eventDateId, stale),
        ),
      );
  },

  /** Lists per-date limit rows for an item, sorted by event-date start ascending. */
  listForItem: async (itemId: string): Promise<ItemDateLimitSummary[]> => {
    const rows = await db
      .select({
        eventDateId: itemDateLimits.eventDateId,
        limit: itemDateLimits.limit,
      })
      .from(itemDateLimits)
      .innerJoin(eventDates, eq(itemDateLimits.eventDateId, eventDates.id))
      .where(eq(itemDateLimits.itemId, itemId))
      .orderBy(asc(eventDates.startsAt), asc(eventDates.id));
    return rows;
  },

  /**
   * Batches per-date limit rows for multiple items, sorted by event-date start ascending.
   * The returned map always contains an entry for every requested itemId (empty array when none).
   */
  findItemDateLimitsByItemIds: async (
    itemIds: readonly string[],
  ): Promise<Map<string, ItemDateLimitSummary[]>> => {
    const result = new Map<string, ItemDateLimitSummary[]>();
    for (const id of itemIds) result.set(id, []);
    if (itemIds.length === 0) return result;
    const rows = await db
      .select({
        itemId: itemDateLimits.itemId,
        eventDateId: itemDateLimits.eventDateId,
        limit: itemDateLimits.limit,
      })
      .from(itemDateLimits)
      .innerJoin(eventDates, eq(itemDateLimits.eventDateId, eventDates.id))
      .where(inArray(itemDateLimits.itemId, [...itemIds]))
      .orderBy(
        asc(itemDateLimits.itemId),
        asc(eventDates.startsAt),
        asc(eventDates.id),
      );
    for (const row of rows) {
      const bucket = result.get(row.itemId);
      if (!bucket) continue;
      bucket.push({ eventDateId: row.eventDateId, limit: row.limit });
    }
    return result;
  },

  /** Returns whether any per-date limit rows exist for the given item. */
  countForItem: async (itemId: string): Promise<number> => {
    const rows = await db
      .select({ eventDateId: itemDateLimits.eventDateId })
      .from(itemDateLimits)
      .where(eq(itemDateLimits.itemId, itemId));
    return rows.length;
  },
});
