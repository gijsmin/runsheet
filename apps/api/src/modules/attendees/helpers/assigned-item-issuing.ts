import { randomUUID } from "node:crypto";
import { clientOperationIdSchema } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import type { GraphQLContext } from "@/core/graphql/context";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import {
  recordAssignedItemIssued,
  recordAssignedItemIssueUndone,
} from "../activity";
import type { toAttendeeParent } from "../mapper";
import { buildAssignedItemActivityLookups } from "./assigned-item-activity-meta";
import { freshAttendeeParent } from "./fresh-attendee";
import {
  type AttendeeIdempotencyArgs,
  runWithAttendeeIdempotency,
  withAttendeeIdempotencyRace,
} from "./idempotency";
import {
  isIssueUndoable,
  orderByCreatedAtThenId,
  selectIssuableOrdered,
} from "./issue-eligibility";
import {
  reloadAssignedItemsForMutation,
  requireAssignedItemsForMutation,
} from "./references";

/**
 * Issues a batch of assigned items (`item.issue`; issue_source = internal on the
 * attendee-detail path). Single-issue (`rejectIneligible`) rejects an ineligible
 * row; grouped issue skips ineligible rows. Eligible rows (approved + unissued +
 * non-deleted) are issued and each records `assigned_item.issued`, all in one
 * transaction; a forbidden caller is rejected before any write. The per-request
 * assigned-items loader cache is cleared so the returned attendee re-resolves.
 */
export const applyIssueAssignedItems = async (
  ctx: GraphQLContext,
  args: {
    assignedItemIds: readonly string[];
    clientOperationId?: string | null | undefined;
    rejectIneligible: boolean;
  },
): Promise<ReturnType<typeof toAttendeeParent>> => {
  requireAuth(ctx);
  const { attendee, event, workspaceId } =
    await requireAssignedItemsForMutation(ctx, args.assignedItemIds);

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "item.issue",
  });
  assertEventEditable(event);

  const actorUserId = ctx.user.id;
  const assignedItemIds = [...new Set(args.assignedItemIds)].sort();
  const clientOperationId =
    args.clientOperationId == null
      ? undefined
      : parseInput(clientOperationIdSchema, args.clientOperationId);
  const idempotency: AttendeeIdempotencyArgs = {
    repos: ctx.repos,
    workspaceId,
    userId: actorUserId,
    clientOperationId,
    operationType: "issueAssignedItems",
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
        const eligible = selectIssuableOrdered(assignedItems);
        if (args.rejectIneligible && eligible.length < assignedItems.length) {
          throw new ApiError("INVALID_INPUT", "Assigned item is not issuable");
        }
        if (eligible.length === 0) return { attendeeId: locked.id };

        const lookups = await buildAssignedItemActivityLookups(repos, {
          itemIds: eligible.map((row) => row.itemId),
          eventDateIds: eligible.map((row) => row.eventDateId),
          timezone: event.timezone,
        });
        const issued = await repos.assignedItems.issueByIds({
          ids: eligible.map((row) => row.id),
          issuedByActorType: "user",
          issuedByActorId: actorUserId,
          issueSource: "internal",
        });
        if (issued.length === 0) return { attendeeId: locked.id };

        changed = true;
        await repos.attendees.touch(locked.id, { updatedBy: actorUserId });
        const groupId = randomUUID();
        const issuedIds = new Set(issued.map((row) => row.id));
        for (const row of eligible) {
          if (!issuedIds.has(row.id)) continue;
          await recordAssignedItemIssued(repos, {
            workspaceId,
            eventId: event.id,
            actorUserId,
            attendeeId: locked.id,
            assignedItemId: row.id,
            itemId: row.itemId,
            itemName: lookups.itemNameFor(row.itemId),
            eventDateId: row.eventDateId,
            eventDateLabel: lookups.eventDateLabelFor(row.eventDateId),
            groupId,
            issueSource: "internal",
          });
        }
        return { attendeeId: locked.id };
      }),
    ),
  );

  if (changed) ctx.loaders.assignedItemsByAttendeeId.clear(attendee.id);
  return freshAttendeeParent(ctx, outcome.attendeeId);
};

/**
 * Reverses issuing on a batch (`item.issue`): clears `issued_*` and records
 * `assigned_item.issue_undone`. Single (`rejectIneligible`) rejects a not-issued
 * row; grouped skips not-issued rows. Never deletes the row and never touches the
 * `check_ins` record (the two flows are independent).
 */
export const applyUndoIssueAssignedItems = async (
  ctx: GraphQLContext,
  args: {
    assignedItemIds: readonly string[];
    clientOperationId?: string | null | undefined;
    rejectIneligible: boolean;
  },
): Promise<ReturnType<typeof toAttendeeParent>> => {
  requireAuth(ctx);
  const { attendee, event, workspaceId } =
    await requireAssignedItemsForMutation(ctx, args.assignedItemIds);

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "item.issue",
  });
  assertEventEditable(event);

  const actorUserId = ctx.user.id;
  const assignedItemIds = [...new Set(args.assignedItemIds)].sort();
  const clientOperationId =
    args.clientOperationId == null
      ? undefined
      : parseInput(clientOperationIdSchema, args.clientOperationId);
  const idempotency: AttendeeIdempotencyArgs = {
    repos: ctx.repos,
    workspaceId,
    userId: actorUserId,
    clientOperationId,
    operationType: "undoIssueAssignedItems",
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
        const undoable = orderByCreatedAtThenId(
          assignedItems.filter(isIssueUndoable),
        );
        if (args.rejectIneligible && undoable.length < assignedItems.length) {
          throw new ApiError("INVALID_INPUT", "Assigned item is not issued");
        }
        if (undoable.length === 0) return { attendeeId: locked.id };

        const lookups = await buildAssignedItemActivityLookups(repos, {
          itemIds: undoable.map((row) => row.itemId),
          eventDateIds: undoable.map((row) => row.eventDateId),
          timezone: event.timezone,
        });
        const reverted = await repos.assignedItems.undoIssueByIds({
          ids: undoable.map((row) => row.id),
        });
        if (reverted.length === 0) return { attendeeId: locked.id };

        changed = true;
        await repos.attendees.touch(locked.id, { updatedBy: actorUserId });
        const groupId = randomUUID();
        const revertedIds = new Set(reverted.map((row) => row.id));
        for (const row of undoable) {
          if (!revertedIds.has(row.id)) continue;
          await recordAssignedItemIssueUndone(repos, {
            workspaceId,
            eventId: event.id,
            actorUserId,
            attendeeId: locked.id,
            assignedItemId: row.id,
            itemId: row.itemId,
            itemName: lookups.itemNameFor(row.itemId),
            eventDateId: row.eventDateId,
            eventDateLabel: lookups.eventDateLabelFor(row.eventDateId),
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
