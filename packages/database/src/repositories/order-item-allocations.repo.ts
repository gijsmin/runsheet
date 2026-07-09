import { asc, eq, inArray } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type NewOrderItemAllocation,
  type OrderItemAllocation,
  orderItemAllocations,
} from "../schema";
import type { DbClient } from "../types";

export type CreateOrderItemAllocationInput = Pick<
  NewOrderItemAllocation,
  "workspaceId" | "eventId" | "orderId" | "itemId" | "scope" | "limit"
> &
  Partial<Pick<NewOrderItemAllocation, "eventDateId">>;

export type OrderItemAllocationsRepository = ReturnType<
  typeof createOrderItemAllocationsRepository
>;

/** Repository factory for the `order_item_allocations` table. */
export const createOrderItemAllocationsRepository = (db: DbClient) => ({
  /** Inserts one allocation slot; the partial unique indexes reject duplicate slots. */
  create: (
    input: CreateOrderItemAllocationInput,
  ): Promise<OrderItemAllocation> =>
    db
      .insert(orderItemAllocations)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "orderItemAllocations",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Lists one order's allocation slots. */
  listForOrder: (orderId: string): Promise<OrderItemAllocation[]> =>
    db
      .select()
      .from(orderItemAllocations)
      .where(eq(orderItemAllocations.orderId, orderId))
      .orderBy(
        asc(orderItemAllocations.createdAt),
        asc(orderItemAllocations.id),
      ),

  /** Batch read backing the Order.itemAllocations DataLoader. */
  listByOrderIds: (args: {
    orderIds: readonly string[];
  }): Promise<OrderItemAllocation[]> => {
    if (args.orderIds.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(orderItemAllocations)
      .where(inArray(orderItemAllocations.orderId, [...args.orderIds]))
      .orderBy(
        asc(orderItemAllocations.createdAt),
        asc(orderItemAllocations.id),
      );
  },

  /** Updates one slot's quantity limit (slot identity — item/date/scope — is immutable). */
  updateLimit: (args: {
    id: string;
    limit: number;
  }): Promise<OrderItemAllocation> =>
    db
      .update(orderItemAllocations)
      .set({ limit: args.limit, updatedAt: new Date() })
      .where(eq(orderItemAllocations.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "orderItemAllocations",
            "updateLimit",
            "update returned no rows",
          );
        }
        return row;
      }),

  /** Removes an allocation slot (configuration diff). */
  deleteById: async (id: string): Promise<void> => {
    await db
      .delete(orderItemAllocations)
      .where(eq(orderItemAllocations.id, id));
  },
});
