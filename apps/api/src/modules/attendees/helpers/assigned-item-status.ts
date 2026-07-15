import { randomUUID } from "node:crypto";
import type {
  AssignedItem,
  AssignedItemStatus,
  Repositories,
} from "@runsheet/database";
import { clientOperationIdSchema } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import type { GraphQLContext } from "@/core/graphql/context";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import type { toAttendeeParent } from "../mapper";
import { buildAssignedItemActivityLookups } from "./assigned-item-activity-meta";
import { isAllowedAssignedItemTransition } from "./assigned-item-transitions";
import { freshAttendeeParent } from "./fresh-attendee";
import {
  type AttendeeIdempotencyArgs,
  runWithAttendeeIdempotency,
  withAttendeeIdempotencyRace,
} from "./idempotency";
import {
  reloadAssignedItemsForMutation,
  requireAssignedItemsForMutation,
} from "./references";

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
    clientOperationId?: string | null | undefined;
    status: AssignedItemStatus;
    record: RecordStatusActivity;
  },
): Promise<ReturnType<typeof toAttendeeParent>> => {
  requireAuth(ctx);
  const { attendee, event, workspaceId } =
    await requireAssignedItemsForMutation(ctx, args.assignedItemIds);

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "item.approve",
  });
  assertEventEditable(event);

  const target = args.status;
  const actorUserId = ctx.user.id;
  const assignedItemIds = [...new Set(args.assignedItemIds)].sort();
  const clientOperationId =
    args.clientOperationId == null
      ? undefined
      : parseInput(clientOperationIdSchema, args.clientOperationId);
  const operationType =
    target === "approved"
      ? "approveAssignedItems"
      : target === "declined"
        ? "declineAssignedItems"
        : target === "revoked"
          ? "revokeAssignedItems"
          : "restoreAssignedItems";
  const idempotency: AttendeeIdempotencyArgs = {
    repos: ctx.repos,
    workspaceId,
    userId: actorUserId,
    clientOperationId,
    operationType,
    payload: { assignedItemIds },
  };
  let changed = false;

  const outcome = await withAttendeeIdempotencyRace(idempotency, () =>
    ctx.db.transaction(async ({ repos }) =>
      runWithAttendeeIdempotency({ ...idempotency, repos }, async () => {
        const locked = await repos.attendees.lockById(attendee.id);
        if (!locked || locked.deletedAt !== null) {
          throw new ApiError("NOT_FOUND", "Attendee not found");
        }
        const assignedItems = await reloadAssignedItemsForMutation(repos, {
          ids: assignedItemIds,
          attendeeId: locked.id,
          eventId: event.id,
          workspaceId,
        });
        const toUpdate: AssignedItem[] = [];
        for (const row of assignedItems) {
          if (row.status === target) continue;
          if (!isAllowedAssignedItemTransition(row.status, target)) {
            throw new ApiError(
              "ASSIGNED_ITEM_INVALID_TRANSITION",
              `Cannot change an assigned item from ${row.status} to ${target}`,
            );
          }
          if (target === "revoked" && row.issuedAt !== null) {
            throw new ApiError(
              "ASSIGNED_ITEM_INVALID_TRANSITION",
              "Cannot revoke an issued assigned item; undo the issue first",
            );
          }
          toUpdate.push(row);
        }
        if (toUpdate.length === 0) return { attendeeId: locked.id };

        const lookups = await buildAssignedItemActivityLookups(repos, {
          itemIds: toUpdate.map((row) => row.itemId),
          eventDateIds: toUpdate.map((row) => row.eventDateId),
          timezone: event.timezone,
        });
        const updated = await repos.assignedItems.updateStatusByIds({
          ids: toUpdate.map((row) => row.id),
          status: target,
        });
        if (updated.length === 0) return { attendeeId: locked.id };

        changed = true;
        await repos.attendees.touch(locked.id, { updatedBy: actorUserId });
        const groupId = randomUUID();
        for (const item of updated) {
          await args.record(repos, {
            workspaceId,
            eventId: event.id,
            actorUserId,
            attendeeId: locked.id,
            assignedItemId: item.id,
            itemId: item.itemId,
            itemName: lookups.itemNameFor(item.itemId),
            eventDateId: item.eventDateId,
            eventDateLabel: lookups.eventDateLabelFor(item.eventDateId),
            groupId,
          });
        }
        return { attendeeId: locked.id };
      }),
    ),
  );

  if (changed) ctx.loaders.assignedItemsByAttendeeId.clear(attendee.id);
  return freshAttendeeParent(ctx, outcome.attendeeId);
};
