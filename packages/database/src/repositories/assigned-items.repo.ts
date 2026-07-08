import { and, asc, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import type { ActorType, AssignedItemStatus, IssueSource } from "../enums";
import { throwRepoInvariant } from "../errors";
import {
  type AssignedItem,
  assignedItems,
  type NewAssignedItem,
} from "../schema";
import type { DbClient } from "../types";

export type CreateAssignedItemInput = Pick<
  NewAssignedItem,
  "workspaceId" | "eventId" | "attendeeId" | "itemId"
> &
  Partial<Pick<NewAssignedItem, "eventDateId" | "status" | "createdBy">>;

export type AssignedItemsRepository = ReturnType<
  typeof createAssignedItemsRepository
>;

/** Repository factory for the `assigned_items` table (foundation slice). */
export const createAssignedItemsRepository = (db: DbClient) => ({
  /** Inserts one assigned-item row. */
  create: (input: CreateAssignedItemInput): Promise<AssignedItem> =>
    db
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
      }),

  /** Inserts one row per unit for a quantity assignment (one row = one unit). */
  createMany: (
    inputs: readonly CreateAssignedItemInput[],
  ): Promise<AssignedItem[]> => {
    if (inputs.length === 0) return Promise.resolve([]);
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

  /** Lists assigned items for attendees, excluding soft-deleted rows by default. */
  listByAttendeeIds: (args: {
    attendeeIds: readonly string[];
    includeDeleted?: boolean;
    status?: AssignedItemStatus;
  }): Promise<AssignedItem[]> => {
    if (args.attendeeIds.length === 0) return Promise.resolve([]);
    const filters = [inArray(assignedItems.attendeeId, [...args.attendeeIds])];
    if (!args.includeDeleted) filters.push(isNull(assignedItems.deletedAt));
    if (args.status) filters.push(eq(assignedItems.status, args.status));
    return db
      .select()
      .from(assignedItems)
      .where(and(...filters))
      .orderBy(asc(assignedItems.attendeeId), asc(assignedItems.createdAt));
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
   * and this write is skipped instead of force-flipped. Returns the updated
   * rows.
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
      .set({ status: args.status, updatedAt: args.updatedAt ?? new Date() })
      .where(and(...filters))
      .returning();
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
