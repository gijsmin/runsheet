import { randomUUID } from "node:crypto";
import type {
  AssignedItem,
  AssignedItemStatus,
  Repositories,
} from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { toAttendeeParent } from "../mapper";
import { buildAssignedItemActivityLookups } from "./assigned-item-activity-meta";
import { isAllowedAssignedItemTransition } from "./assigned-item-transitions";
import { requireAssignedItemsForMutation } from "./references";

/** Per-id activity writer (e.g. `recordAssignedItemApproved`). */
type RecordStatusActivity = (
  repos: Repositories,
  args: {
    workspaceId: string;
    eventId: string;
    actorUserId: string;
    attendeeId: string;
    assignedItemId: string;
    itemId: string;
    itemName: string;
    eventDateId: string | null;
    eventDateLabel: string | null;
    groupId: string;
  },
) => Promise<void>;

/**
 * Shared orchestration for the assigned-item status transitions
 * (approve/decline/revoke/restore). Resolves + validates the batch (single
 * attendee/event, non-deleted), enforces `item.approve`, asserts the event is
 * editable, then applies the strict state machine:
 *
 * - a row already at the target status is an idempotent no-op (skipped — no
 *   status write and no duplicate activity row, mirroring `approve-attendee`);
 * - a legal transition (`pending->approved/declined`, `approved->revoked`,
 *   `revoked->pending/approved`, `declined->approved` — the latter two are
 *   reactivation, restoring a prior unit row on a quantity increase) is
 *   applied;
 * - revoking an already-issued copy is rejected (issued copies are locked, 0035 —
 *   undo the issue first);
 * - any illegal source status (or a revoke of an issued copy) rejects the WHOLE
 *   batch with `ASSIGNED_ITEM_INVALID_TRANSITION` before any write (atomic).
 *
 * The changed rows' status update + one activity row each commit in a single
 * transaction, then the per-request assigned-items loader cache is cleared so
 * the returned attendee re-resolves the fresh statuses.
 *
 * Over-approval / allocation limits are NOT enforced — no allocation model
 * exists in the current assigned-item code path; that guard lands with the held
 * order/allocation layer (WP-24 / spec 0032). The frontend only ever sends the
 * eligible ids for an action, but this stays correct for any non-deleted subset.
 */
export const applyAssignedItemsStatus = async (
  ctx: GraphQLContext,
  args: {
    assignedItemIds: readonly string[];
    status: AssignedItemStatus;
    record: RecordStatusActivity;
    /** Current reviewer note stored on declined rows (spec 0032 D6). */
    reviewNote?: string | null;
  },
): Promise<ReturnType<typeof toAttendeeParent>> => {
  requireAuth(ctx);
  const { attendee, event, workspaceId, assignedItems } =
    await requireAssignedItemsForMutation(ctx, args.assignedItemIds);

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "item.approve",
  });
  assertEventEditable(event);

  const target = args.status;
  const actorUserId = ctx.user.id;

  // Source status comes from the rows already loaded by
  // `requireAssignedItemsForMutation`, so the transition check below needs no
  // extra read.
  const toUpdate: AssignedItem[] = [];
  for (const row of assignedItems) {
    if (row.status === target) continue; // idempotent no-op
    if (!isAllowedAssignedItemTransition(row.status, target)) {
      throw new ApiError(
        "ASSIGNED_ITEM_INVALID_TRANSITION",
        `Cannot change an assigned item from ${row.status} to ${target}`,
      );
    }
    // Issued copies are locked (0035): the issue must be undone (revoke-issued)
    // before the assignment status can be revoked. Server-side backstop — the UI
    // already excludes issued copies from every revoke control.
    if (target === "revoked" && row.issuedAt !== null) {
      throw new ApiError(
        "ASSIGNED_ITEM_INVALID_TRANSITION",
        "Cannot revoke an issued assigned item; undo the issue first",
      );
    }
    toUpdate.push(row);
  }

  // Every row was a no-op: nothing to write, the cached statuses are still
  // accurate, so return without touching the DB or the loader cache.
  if (toUpdate.length === 0) {
    return toAttendeeParent(attendee);
  }

  const ids = toUpdate.map((row) => row.id);

  // Item/date snapshots for the changed rows (two id-batched reads), plus one
  // group id shared by every row in this status operation so the frontend
  // collapses them.
  const lookups = await buildAssignedItemActivityLookups(ctx.repos, {
    itemIds: toUpdate.map((row) => row.itemId),
    eventDateIds: toUpdate.map((row) => row.eventDateId),
    timezone: event.timezone,
  });
  const groupId = randomUUID();

  // Blank notes clear rather than store empty strings.
  const reviewNote =
    args.reviewNote === undefined ? undefined : args.reviewNote?.trim() || null;

  await ctx.db.transaction(async ({ repos }) => {
    await repos.assignedItems.updateStatusByIds({ ids, status: target });
    if (target === "declined" && reviewNote !== undefined) {
      for (const id of ids) {
        await repos.assignedItems.setReviewNote({ id, reviewNote });
      }
    }
    for (const item of toUpdate) {
      await args.record(repos, {
        workspaceId,
        eventId: event.id,
        actorUserId,
        attendeeId: attendee.id,
        assignedItemId: item.id,
        itemId: item.itemId,
        itemName: lookups.itemNameFor(item.itemId),
        eventDateId: item.eventDateId,
        eventDateLabel: lookups.eventDateLabelFor(item.eventDateId),
        groupId,
      });
    }
  });

  // Clear the per-request loader cache here, after the transaction commits.
  ctx.loaders.assignedItemsByAttendeeId.clear(attendee.id);

  return toAttendeeParent(attendee);
};
