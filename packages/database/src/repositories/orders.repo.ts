import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  inArray,
  isNull,
  sql,
} from "drizzle-orm";
import type { OrderStatus } from "../enums";
import { throwRepoInvariant } from "../errors";
import { events, type NewOrder, type Order, orders } from "../schema";
import type { DbClient } from "../types";

/**
 * Default read shape: every column except `access_key`. The stored key is a
 * write-capable bearer secret (spec 0032 D2) and must never ride along on
 * general-purpose reads — only `findByAccessKey` (portal resolution),
 * `getAccessKeyById` (reveal), and `setAccessKey` (send/regenerate) touch it.
 */
const { accessKey: _accessKey, ...orderReadColumns } = getTableColumns(orders);

export type OrderRow = Omit<Order, "accessKey">;

export type CreateOrderInput = Pick<
  NewOrder,
  "workspaceId" | "eventId" | "partnerId" | "displayNumber"
> &
  Partial<
    Pick<
      NewOrder,
      | "approvalMode"
      | "deadlineAt"
      | "maxAttendees"
      | "allowEditsAfterSubmit"
      | "instructions"
      | "portalTemplateId"
      | "createdBy"
      | "updatedBy"
    >
  >;

export type UpdateOrderInput = Partial<
  Pick<
    NewOrder,
    | "status"
    | "approvalMode"
    | "deadlineAt"
    | "maxAttendees"
    | "allowEditsAfterSubmit"
    | "instructions"
    | "portalTemplateId"
    | "portalActive"
    | "portalLastOpenedAt"
    | "submittedAt"
    | "approvedAt"
    | "declinedAt"
    | "closedAt"
    | "changesRequestedMessage"
    | "updatedBy"
  >
>;

export type ListOrdersFilter = {
  status?: OrderStatus;
  partnerId?: string;
  includeDeleted?: boolean;
};

export type LargestEventOrderCount = {
  eventId: string | null;
  eventName: string | null;
  count: number;
};

export type OrdersRepository = ReturnType<typeof createOrdersRepository>;

/**
 * Same-workspace/event integrity guard for order attachment (spec 0032): the
 * FK alone cannot enforce that a row attached to an order belongs to the
 * order's workspace/event. Shared by the attendee and assigned-item write
 * paths (internal review and the 0033 portal).
 */
export const assertRowMatchesOrder = async (
  db: DbClient,
  args: { orderId: string; workspaceId: string; eventId: string },
): Promise<void> => {
  const [row] = await db
    .select({ workspaceId: orders.workspaceId, eventId: orders.eventId })
    .from(orders)
    .where(and(eq(orders.id, args.orderId), isNull(orders.deletedAt)))
    .limit(1);
  if (
    !row ||
    row.workspaceId !== args.workspaceId ||
    row.eventId !== args.eventId
  ) {
    throwRepoInvariant(
      "orders",
      "assertRowMatchesOrder",
      "order attachment must stay within the order's workspace and event",
    );
  }
};

/** Repository factory for the `orders` table. */
export const createOrdersRepository = (db: DbClient) => ({
  /** Inserts an order row; `displayNumber` comes from `nextDisplayNumberForEvent` under the lock. */
  create: (input: CreateOrderInput): Promise<OrderRow> =>
    db
      .insert(orders)
      .values(input)
      .returning(orderReadColumns)
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "orders",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Reads one order (without the access key) by id, soft-deleted included. */
  findById: (id: string): Promise<OrderRow | null> =>
    db
      .select(orderReadColumns)
      .from(orders)
      .where(eq(orders.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Batch read backing DataLoaders; soft-deleted rows included. */
  findByIds: (args: { ids: readonly string[] }): Promise<OrderRow[]> => {
    if (args.ids.length === 0) return Promise.resolve([]);
    return db
      .select(orderReadColumns)
      .from(orders)
      .where(inArray(orders.id, [...args.ids]));
  },

  /** Lists an event's orders, newest display number first. */
  listForEvent: (args: {
    eventId: string;
    filter?: ListOrdersFilter;
  }): Promise<OrderRow[]> => {
    const filters = [eq(orders.eventId, args.eventId)];
    if (!args.filter?.includeDeleted) filters.push(isNull(orders.deletedAt));
    if (args.filter?.status)
      filters.push(eq(orders.status, args.filter.status));
    if (args.filter?.partnerId) {
      filters.push(eq(orders.partnerId, args.filter.partnerId));
    }
    return db
      .select(orderReadColumns)
      .from(orders)
      .where(and(...filters))
      .orderBy(desc(orders.displayNumber), asc(orders.id));
  },

  /** Patches mutable order fields; lifecycle timestamps/status are the API layer's responsibility. */
  update: (id: string, input: UpdateOrderInput): Promise<OrderRow> =>
    db
      .update(orders)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning(orderReadColumns)
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "orders",
            "update",
            "update returned no rows",
          );
        }
        return row;
      }),

  /** Soft-deletes an order (draft-only rule enforced at the API layer). */
  softDelete: (args: {
    id: string;
    updatedBy?: string | null;
  }): Promise<OrderRow> =>
    db
      .update(orders)
      .set({
        deletedAt: new Date(),
        updatedAt: new Date(),
        ...(args.updatedBy !== undefined ? { updatedBy: args.updatedBy } : {}),
      })
      .where(eq(orders.id, args.id))
      .returning(orderReadColumns)
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "orders",
            "softDelete",
            "update returned no rows",
          );
        }
        return row;
      }),

  /** Serializes display-number allocation for one event inside the current transaction. */
  lockEventOrders: async (eventId: string): Promise<void> => {
    await db.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${eventId}, 4::bigint))`,
    );
  },

  /**
   * Per-order serialization point for allocation-affecting writes (spec 0032):
   * internal review reactivations, allocation config changes, and the 0033
   * item-request reconcile + submit paths all take this lock so allocation
   * counting never overshoots a limit under concurrency.
   */
  lockOrderAllocations: async (orderId: string): Promise<void> => {
    await db.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${orderId}, 5::bigint))`,
    );
  },

  /**
   * Allocates the next per-event display number as max(display_number) + 1
   * over ALL rows incl. soft-deleted (never row count, so deleted numbers are
   * not reused). Run inside the create transaction after `lockEventOrders`.
   */
  nextDisplayNumberForEvent: (eventId: string): Promise<number> =>
    db
      .select({
        value: sql<number>`coalesce(max(${orders.displayNumber}), 0) + 1`,
      })
      .from(orders)
      .where(eq(orders.eventId, eventId))
      .then(([row]) => Number(row?.value ?? 1)),

  /** Resolves a live order by its portal access key (0033 portal resolution path). */
  findByAccessKey: (key: string): Promise<OrderRow | null> =>
    db
      .select(orderReadColumns)
      .from(orders)
      .where(and(eq(orders.accessKey, key), isNull(orders.deletedAt)))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Credential path only (reveal/regenerate): reads the stored key by order id. */
  getAccessKeyById: (id: string): Promise<string | null> =>
    db
      .select({ accessKey: orders.accessKey })
      .from(orders)
      .where(eq(orders.id, id))
      .limit(1)
      .then(([row]) => row?.accessKey ?? null),

  /** Credential path only (send/regenerate): replaces the stored key atomically. */
  setAccessKey: async (args: {
    id: string;
    accessKey: string;
    updatedBy?: string | null;
  }): Promise<void> => {
    const rows = await db
      .update(orders)
      .set({
        accessKey: args.accessKey,
        updatedAt: new Date(),
        ...(args.updatedBy !== undefined ? { updatedBy: args.updatedBy } : {}),
      })
      .where(eq(orders.id, args.id))
      .returning({ id: orders.id });
    if (rows.length === 0) {
      throwRepoInvariant("orders", "setAccessKey", "update returned no rows");
    }
  },

  /** Counts non-deleted orders in one event (plan-limit gate; drafts count). */
  countForEvent: (eventId: string): Promise<number> =>
    db
      .select({ value: count() })
      .from(orders)
      .where(and(eq(orders.eventId, eventId), isNull(orders.deletedAt)))
      .then(([row]) => Number(row?.value ?? 0)),

  /** Largest per-event non-deleted order count in a workspace (plan usage read model). */
  countLargestForWorkspace: async (
    workspaceId: string,
  ): Promise<LargestEventOrderCount> => {
    const [row] = await db
      .select({
        eventId: events.id,
        eventName: events.name,
        value: count(orders.id),
      })
      .from(events)
      .leftJoin(
        orders,
        and(eq(orders.eventId, events.id), isNull(orders.deletedAt)),
      )
      .where(and(eq(events.workspaceId, workspaceId), isNull(events.deletedAt)))
      .groupBy(events.id, events.name)
      .orderBy(desc(count(orders.id)))
      .limit(1);
    return {
      eventId: row?.eventId ?? null,
      eventName: row?.eventName ?? null,
      count: Number(row?.value ?? 0),
    };
  },
});
