import { and, asc, eq, inArray } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type NewOrderGuestlistAccess,
  type OrderGuestlistAccess,
  orderGuestlistAccess,
} from "../schema";
import type { DbClient } from "../types";

export type CreateOrderGuestlistAccessInput = Pick<
  NewOrderGuestlistAccess,
  "workspaceId" | "eventId" | "orderId" | "guestlistId"
>;

export type OrderGuestlistAccessRepository = ReturnType<
  typeof createOrderGuestlistAccessRepository
>;

/** Repository factory for the `order_guestlist_access` table. */
export const createOrderGuestlistAccessRepository = (db: DbClient) => ({
  /** Grants a guestlist to an order. */
  create: (
    input: CreateOrderGuestlistAccessInput,
  ): Promise<OrderGuestlistAccess> =>
    db
      .insert(orderGuestlistAccess)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "orderGuestlistAccess",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Lists one order's allowed guestlists. */
  listForOrder: (orderId: string): Promise<OrderGuestlistAccess[]> =>
    db
      .select()
      .from(orderGuestlistAccess)
      .where(eq(orderGuestlistAccess.orderId, orderId))
      .orderBy(
        asc(orderGuestlistAccess.createdAt),
        asc(orderGuestlistAccess.id),
      ),

  /** Batch read backing the Order.guestlistAccess DataLoader. */
  listByOrderIds: (args: {
    orderIds: readonly string[];
  }): Promise<OrderGuestlistAccess[]> => {
    if (args.orderIds.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(orderGuestlistAccess)
      .where(inArray(orderGuestlistAccess.orderId, [...args.orderIds]))
      .orderBy(
        asc(orderGuestlistAccess.createdAt),
        asc(orderGuestlistAccess.id),
      );
  },

  /** Revokes a guestlist grant from an order (configuration diff). */
  deleteByOrderAndGuestlist: async (args: {
    orderId: string;
    guestlistId: string;
  }): Promise<void> => {
    await db
      .delete(orderGuestlistAccess)
      .where(
        and(
          eq(orderGuestlistAccess.orderId, args.orderId),
          eq(orderGuestlistAccess.guestlistId, args.guestlistId),
        ),
      );
  },
});
