import { and, asc, eq, inArray } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type NewOrderContact,
  type OrderContact,
  orderContacts,
} from "../schema";
import type { DbClient } from "../types";

export type CreateOrderContactInput = Pick<
  NewOrderContact,
  "workspaceId" | "eventId" | "orderId" | "partnerContactId" | "recipientName"
> &
  Partial<Pick<NewOrderContact, "recipientEmail" | "isPrimary">>;

export type UpdateOrderContactInput = Partial<
  Pick<
    NewOrderContact,
    "recipientName" | "recipientEmail" | "isPrimary" | "inviteSentAt"
  >
>;

export type OrderContactsRepository = ReturnType<
  typeof createOrderContactsRepository
>;

/** Repository factory for the `order_contacts` table. */
export const createOrderContactsRepository = (db: DbClient) => ({
  /** Inserts an order contact with its initial name/email snapshot. */
  create: (input: CreateOrderContactInput): Promise<OrderContact> =>
    db
      .insert(orderContacts)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "orderContacts",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Reads one order contact by id. */
  findById: (id: string): Promise<OrderContact | null> =>
    db
      .select()
      .from(orderContacts)
      .where(eq(orderContacts.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Lists one order's contacts, primary first. */
  listForOrder: (orderId: string): Promise<OrderContact[]> =>
    db
      .select()
      .from(orderContacts)
      .where(eq(orderContacts.orderId, orderId))
      .orderBy(asc(orderContacts.createdAt), asc(orderContacts.id)),

  /** Batch read backing the Order.contacts DataLoader. */
  listByOrderIds: (args: {
    orderIds: readonly string[];
  }): Promise<OrderContact[]> => {
    if (args.orderIds.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(orderContacts)
      .where(inArray(orderContacts.orderId, [...args.orderIds]))
      .orderBy(asc(orderContacts.createdAt), asc(orderContacts.id));
  },

  /** Patches a contact row (re-snapshots and `invite_sent_at` stamps included). */
  update: (id: string, input: UpdateOrderContactInput): Promise<OrderContact> =>
    db
      .update(orderContacts)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(orderContacts.id, id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "orderContacts",
            "update",
            "update returned no rows",
          );
        }
        return row;
      }),

  /** Removes a contact selection from an order (configuration diff). */
  deleteByOrderAndPartnerContact: async (args: {
    orderId: string;
    partnerContactId: string;
  }): Promise<void> => {
    await db
      .delete(orderContacts)
      .where(
        and(
          eq(orderContacts.orderId, args.orderId),
          eq(orderContacts.partnerContactId, args.partnerContactId),
        ),
      );
  },
});
