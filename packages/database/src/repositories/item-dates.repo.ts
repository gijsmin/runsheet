import { asc, eq, inArray } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import { type ItemDate, itemDates, type NewItemDate } from "../schema";
import type { DbClient } from "../types";

export type CreateItemDateInput = Pick<
  NewItemDate,
  "workspaceId" | "itemId" | "eventDateId"
>;

export type EventDateItemReference = {
  eventDateId: string;
  itemId: string;
};

export type ItemDatesRepository = ReturnType<typeof createItemDatesRepository>;

/** Repository factory for the `item_dates` table. */
export const createItemDatesRepository = (db: DbClient) => ({
  /** Inserts one item/event-date link. */
  create: (input: CreateItemDateInput): Promise<ItemDate> =>
    db
      .insert(itemDates)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "itemDates",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Deletes all date links for an item. */
  removeByItem: async (itemId: string): Promise<void> => {
    await db.delete(itemDates).where(eq(itemDates.itemId, itemId));
  },

  /** Replaces all date links for an item; callers should run this in their mutation transaction. */
  replaceForItem: async (args: {
    workspaceId: string;
    itemId: string;
    eventDateIds: readonly string[];
  }): Promise<ItemDate[]> => {
    await db.delete(itemDates).where(eq(itemDates.itemId, args.itemId));
    if (args.eventDateIds.length === 0) return [];
    return db
      .insert(itemDates)
      .values(
        args.eventDateIds.map((eventDateId) => ({
          workspaceId: args.workspaceId,
          itemId: args.itemId,
          eventDateId,
        })),
      )
      .returning();
  },

  /** Lists item/date links for multiple item ids for request-scoped batching. */
  listByItemIds: (args: {
    itemIds: readonly string[];
  }): Promise<ItemDate[]> => {
    if (args.itemIds.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(itemDates)
      .where(inArray(itemDates.itemId, [...args.itemIds]))
      .orderBy(asc(itemDates.itemId), asc(itemDates.eventDateId));
  },

  /** Finds item references for event-date removal preflight, regardless of item lifecycle state. */
  listReferencesForEventDateIds: (args: {
    eventDateIds: readonly string[];
  }): Promise<EventDateItemReference[]> => {
    if (args.eventDateIds.length === 0) return Promise.resolve([]);
    return db
      .select({
        eventDateId: itemDates.eventDateId,
        itemId: itemDates.itemId,
      })
      .from(itemDates)
      .where(inArray(itemDates.eventDateId, [...args.eventDateIds]))
      .orderBy(asc(itemDates.eventDateId), asc(itemDates.itemId));
  },
});
