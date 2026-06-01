import { asc, eq, inArray } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type ItemGuestlist,
  itemGuestlists,
  type NewItemGuestlist,
} from "../schema";
import type { DbClient } from "../types";

export type CreateItemGuestlistInput = Pick<
  NewItemGuestlist,
  "workspaceId" | "itemId" | "guestlistId"
>;

export type GuestlistItemReference = {
  guestlistId: string;
  itemId: string;
};

export type ItemGuestlistsRepository = ReturnType<
  typeof createItemGuestlistsRepository
>;

/** Repository factory for the `item_guestlists` table. */
export const createItemGuestlistsRepository = (db: DbClient) => ({
  /** Inserts one item/guestlist targeting link. */
  create: (input: CreateItemGuestlistInput): Promise<ItemGuestlist> =>
    db
      .insert(itemGuestlists)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "itemGuestlists",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Deletes all guestlist targeting links for an item. */
  removeByItem: async (itemId: string): Promise<void> => {
    await db.delete(itemGuestlists).where(eq(itemGuestlists.itemId, itemId));
  },

  /** Replaces all guestlist targeting links for an item; an empty list means all guestlists. */
  replaceForItem: async (args: {
    workspaceId: string;
    itemId: string;
    guestlistIds: readonly string[];
  }): Promise<ItemGuestlist[]> => {
    await db
      .delete(itemGuestlists)
      .where(eq(itemGuestlists.itemId, args.itemId));
    if (args.guestlistIds.length === 0) return [];
    return db
      .insert(itemGuestlists)
      .values(
        args.guestlistIds.map((guestlistId) => ({
          workspaceId: args.workspaceId,
          itemId: args.itemId,
          guestlistId,
        })),
      )
      .returning();
  },

  /** Lists item/guestlist links for multiple item ids for request-scoped batching. */
  listByItemIds: (args: {
    itemIds: readonly string[];
  }): Promise<ItemGuestlist[]> => {
    if (args.itemIds.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(itemGuestlists)
      .where(inArray(itemGuestlists.itemId, [...args.itemIds]))
      .orderBy(asc(itemGuestlists.itemId), asc(itemGuestlists.guestlistId));
  },

  /** Finds item references for guestlist removal preflight, regardless of item lifecycle state. */
  listReferencesForGuestlistIds: (args: {
    guestlistIds: readonly string[];
  }): Promise<GuestlistItemReference[]> => {
    if (args.guestlistIds.length === 0) return Promise.resolve([]);
    return db
      .select({
        guestlistId: itemGuestlists.guestlistId,
        itemId: itemGuestlists.itemId,
      })
      .from(itemGuestlists)
      .where(inArray(itemGuestlists.guestlistId, [...args.guestlistIds]))
      .orderBy(asc(itemGuestlists.guestlistId), asc(itemGuestlists.itemId));
  },
});
