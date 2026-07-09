import {
  and,
  asc,
  count,
  eq,
  inArray,
  isNotNull,
  isNull,
  sql,
} from "drizzle-orm";
import type {
  ActorType,
  AssignedItemStatus,
  IssueSource,
  ItemRequestScope,
} from "../enums";
import { throwRepoInvariant } from "../errors";
import {
  type AssignedItem,
  assignedItems,
  type NewAssignedItem,
} from "../schema";
import type { DbClient } from "../types";
import { assertRowMatchesOrder } from "./orders.repo";

export type CreateAssignedItemInput = Pick<
  NewAssignedItem,
  "workspaceId" | "eventId" | "itemId"
> &
  Partial<
    Pick<
      NewAssignedItem,
      | "attendeeId"
      | "orderId"
      | "scope"
      | "eventDateId"
      | "status"
      | "createdBy"
      | "reviewNote"
    >
  >;

/** One grouped per-cell request count for an order (consumed by allocation counting). */
export type OrderRequestCellCount = {
  itemId: string;
  eventDateId: string | null;
  scope: ItemRequestScope;
  status: AssignedItemStatus;
  count: number;
};

export type AssignedItemsRepository = ReturnType<
  typeof createAssignedItemsRepository
>;

/** Repository factory for the `assigned_items` table (foundation slice). */
export const createAssignedItemsRepository = (db: DbClient) => ({
  /** Inserts one assigned-item row; order attachment is scope-guarded. */
  create: async (input: CreateAssignedItemInput): Promise<AssignedItem> => {
    if (input.orderId) {
      await assertRowMatchesOrder(db, {
        orderId: input.orderId,
        workspaceId: input.workspaceId,
        eventId: input.eventId,
      });
    }
    return db
      .insert(assignedItems)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "assignedItems",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      });
  },

  /** Inserts one row per unit for a quantity assignment (one row = one unit). */
  createMany: async (
    inputs: readonly CreateAssignedItemInput[],
  ): Promise<AssignedItem[]> => {
    if (inputs.length === 0) return Promise.resolve([]);
    const orderScopes = new Map<
      string,
      { workspaceId: string; eventId: string }
    >();
    for (const input of inputs) {
      if (input.orderId) {
        orderScopes.set(input.orderId, {
          workspaceId: input.workspaceId,
          eventId: input.eventId,
        });
      }
    }
    for (const [orderId, scope] of orderScopes) {
      await assertRowMatchesOrder(db, { orderId, ...scope });
    }
    return db
      .insert(assignedItems)
      .values([...inputs])
      .returning();
  },

  /** Finds an assigned item by id without filtering soft-deleted rows. */
  findById: (id: string): Promise<AssignedItem | null> =>
    db
      .select()
      .from(assignedItems)
      .where(eq(assignedItems.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  /**
   * Lists assigned items for attendees, excluding soft-deleted rows by
   * default. Attendee-keyed by design: only `scope='attendee'` rows are
   * returned so order-level rows never join a person-facing surface
   * (spec 0032).
   */
  listByAttendeeIds: (args: {
    attendeeIds: readonly string[];
    includeDeleted?: boolean;
    status?: AssignedItemStatus;
  }): Promise<AssignedItem[]> => {
    if (args.attendeeIds.length === 0) return Promise.resolve([]);
    const filters = [
      inArray(assignedItems.attendeeId, [...args.attendeeIds]),
      eq(assignedItems.scope, "attendee"),
    ];
    if (!args.includeDeleted) filters.push(isNull(assignedItems.deletedAt));
    if (args.status) filters.push(eq(assignedItems.status, args.status));
    return db
      .select()
      .from(assignedItems)
      .where(and(...filters))
      .orderBy(asc(assignedItems.attendeeId), asc(assignedItems.createdAt));
  },

  /** Lists one order's request rows, optionally narrowed to one scope/status. */
  listByOrderId: (args: {
    orderId: string;
    scope?: ItemRequestScope;
    status?: AssignedItemStatus;
    includeDeleted?: boolean;
  }): Promise<AssignedItem[]> => {
    const filters = [eq(assignedItems.orderId, args.orderId)];
    if (args.scope) filters.push(eq(assignedItems.scope, args.scope));
    if (args.status) filters.push(eq(assignedItems.status, args.status));
    if (!args.includeDeleted) filters.push(isNull(assignedItems.deletedAt));
    return db
      .select()
      .from(assignedItems)
      .where(and(...filters))
      .orderBy(asc(assignedItems.createdAt), asc(assignedItems.id));
  },

  /**
   * Per-cell `(item, event_date?, scope)` request counts for one order,
   * grouped by status over live rows. The allocation counting rule (pending +
   * approved consume capacity) is applied by the caller.
   */
  countCellsByOrderId: async (
    orderId: string,
  ): Promise<OrderRequestCellCount[]> => {
    const rows = await db
      .select({
        itemId: assignedItems.itemId,
        eventDateId: assignedItems.eventDateId,
        scope: assignedItems.scope,
        status: assignedItems.status,
        value: count(),
      })
      .from(assignedItems)
      .where(
        and(
          eq(assignedItems.orderId, orderId),
          isNull(assignedItems.deletedAt),
        ),
      )
      .groupBy(
        assignedItems.itemId,
        assignedItems.eventDateId,
        assignedItems.scope,
        assignedItems.status,
      );
    return rows.map((row) => ({
      itemId: row.itemId,
      eventDateId: row.eventDateId,
      scope: row.scope,
      status: row.status,
      count: Number(row.value),
    }));
  },

  /** Lists assigned items for item definitions, excluding soft-deleted rows by default. */
  listByItemIds: (args: {
    itemIds: readonly string[];
    includeDeleted?: boolean;
    status?: AssignedItemStatus;
  }): Promise<AssignedItem[]> => {
    if (args.itemIds.length === 0) return Promise.resolve([]);
    const filters = [inArray(assignedItems.itemId, [...args.itemIds])];
    if (!args.includeDeleted) filters.push(isNull(assignedItems.deletedAt));
    if (args.status) filters.push(eq(assignedItems.status, args.status));
    return db
      .select()
      .from(assignedItems)
      .where(and(...filters))
      .orderBy(asc(assignedItems.itemId), asc(assignedItems.createdAt));
  },

  /**
   * Sets the lifecycle status on a batch of non-deleted assigned items
   * (approve/decline/revoke/restore). Bumps `updatedAt`; never touches
   * `deletedAt`. When `fromStatus` is set, only rows still at that status are
   * written — a race backstop so a row transitioned between the caller's read
   * and this write is skipped instead of force-flipped. Leaving `declined`
   * clears the current reviewer note in the same write (spec 0032 D6 — the
   * note belongs to the declined state; history stays in activity). Returns
   * the updated rows.
   */
  updateStatusByIds: (args: {
    ids: readonly string[];
    status: AssignedItemStatus;
    fromStatus?: AssignedItemStatus;
    updatedAt?: Date;
  }): Promise<AssignedItem[]> => {
    if (args.ids.length === 0) return Promise.resolve([]);
    const filters = [
      inArray(assignedItems.id, [...args.ids]),
      isNull(assignedItems.deletedAt),
    ];
    if (args.fromStatus) {
      filters.push(eq(assignedItems.status, args.fromStatus));
    }
    return db
      .update(assignedItems)
      .set({
        status: args.status,
        updatedAt: args.updatedAt ?? new Date(),
        ...(args.status !== "declined"
          ? {
              reviewNote: sql`case when ${assignedItems.status} = 'declined' then null else ${assignedItems.reviewNote} end`,
            }
          : {}),
      })
      .where(and(...filters))
      .returning();
  },

  /** Sets or clears the current reviewer note on one row (spec 0032 D6). */
  setReviewNote: async (args: {
    id: string;
    reviewNote: string | null;
  }): Promise<void> => {
    await db
      .update(assignedItems)
      .set({ reviewNote: args.reviewNote, updatedAt: new Date() })
      .where(eq(assignedItems.id, args.id));
  },

  /**
   * Issues a batch of assigned items (0035). Writes `issued_*` only on rows that
   * are eligible at the DB level — approved, not yet issued, not soft-deleted —
   * so an already-issued or ineligible row is silently skipped (a race backstop;
   * the resolver pre-filters and reports skip counts). Returns the rows issued.
   */
  issueByIds: (args: {
    ids: readonly string[];
    issuedByActorType: ActorType;
    issuedByActorId: string | null;
    issueSource: IssueSource;
    issuedAt?: Date;
  }): Promise<AssignedItem[]> => {
    if (args.ids.length === 0) return Promise.resolve([]);
    const now = args.issuedAt ?? new Date();
    return db
      .update(assignedItems)
      .set({
        issuedAt: now,
        issuedByActorType: args.issuedByActorType,
        issuedByActorId: args.issuedByActorId,
        issueSource: args.issueSource,
        updatedAt: now,
      })
      .where(
        and(
          inArray(assignedItems.id, [...args.ids]),
          eq(assignedItems.status, "approved"),
          // Order-scoped rows are never issuable in MVP (spec 0032 —
          // fulfillment for them is future); hard server-side gate.
          eq(assignedItems.scope, "attendee"),
          isNull(assignedItems.issuedAt),
          isNull(assignedItems.deletedAt),
        ),
      )
      .returning();
  },

  /**
   * Reverses issuing on a batch (0035): clears `issued_at`/`issued_by_*`/
   * `issue_source` back to NULL on rows that are currently issued and not
   * soft-deleted. Never deletes the row and never touches `check_ins`. Returns
   * the rows reverted.
   */
  undoIssueByIds: (args: {
    ids: readonly string[];
    updatedAt?: Date;
  }): Promise<AssignedItem[]> => {
    if (args.ids.length === 0) return Promise.resolve([]);
    return db
      .update(assignedItems)
      .set({
        issuedAt: null,
        issuedByActorType: null,
        issuedByActorId: null,
        issueSource: null,
        updatedAt: args.updatedAt ?? new Date(),
      })
      .where(
        and(
          inArray(assignedItems.id, [...args.ids]),
          isNotNull(assignedItems.issuedAt),
          isNull(assignedItems.deletedAt),
        ),
      )
      .returning();
  },

  /** Soft-removes an assigned item (foundation slice has no issuing path). */
  softDelete: (args: { id: string; deletedAt?: Date }): Promise<AssignedItem> =>
    db
      .update(assignedItems)
      .set({
        deletedAt: args.deletedAt ?? new Date(),
        updatedAt: new Date(),
      })
      .where(eq(assignedItems.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "assignedItems",
            "softDelete",
            "update returned no rows",
          );
        }
        return row;
      }),
});
