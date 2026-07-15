import { randomUUID } from "node:crypto";
import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import {
  recordAssignedItemIssued,
  recordAssignedItemIssueUndone,
} from "../activity";
import { toAttendeeParent } from "../mapper";
import { buildAssignedItemActivityLookups } from "./assigned-item-activity-meta";
import { freshAttendeeParent } from "./fresh-attendee";
import {
  isIssueUndoable,
  orderByCreatedAtThenId,
  selectIssuableOrdered,
} from "./issue-eligibility";
import { requireAssignedItemsForMutation } from "./references";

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
  args: { assignedItemIds: readonly string[]; rejectIneligible: boolean },
): Promise<ReturnType<typeof toAttendeeParent>> => {
  requireAuth(ctx);
  const { attendee, event, workspaceId, assignedItems } =
    await requireAssignedItemsForMutation(ctx, args.assignedItemIds);

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "item.issue",
  });
  assertEventEditable(event);

  const eligible = selectIssuableOrdered(assignedItems);
  if (args.rejectIneligible && eligible.length < assignedItems.length) {
    throw new ApiError("INVALID_INPUT", "Assigned item is not issuable");
  }
  if (eligible.length === 0) return toAttendeeParent(attendee);

  const actorUserId = ctx.user.id;
  const lookups = await buildAssignedItemActivityLookups(ctx.repos, {
    itemIds: eligible.map((row) => row.itemId),
    eventDateIds: eligible.map((row) => row.eventDateId),
    timezone: event.timezone,
  });
  const groupId = randomUUID();

  await ctx.db.transaction(async ({ repos }) => {
    const issued = await repos.assignedItems.issueByIds({
      ids: eligible.map((row) => row.id),
      issuedByActorType: "user",
      issuedByActorId: actorUserId,
      issueSource: "internal",
    });
    if (issued.length > 0) {
      // Child-table write: move the attendee's offline-sync watermark with it.
      await repos.attendees.touch(attendee.id, { updatedBy: actorUserId });
    }
    const issuedIds = new Set(issued.map((row) => row.id));
    for (const row of eligible) {
      if (!issuedIds.has(row.id)) continue;
      await recordAssignedItemIssued(repos, {
        workspaceId,
        eventId: event.id,
        actorUserId,
        attendeeId: attendee.id,
        assignedItemId: row.id,
        itemId: row.itemId,
        itemName: lookups.itemNameFor(row.itemId),
        eventDateId: row.eventDateId,
        eventDateLabel: lookups.eventDateLabelFor(row.eventDateId),
        groupId,
        issueSource: "internal",
      });
    }
  });

  ctx.loaders.assignedItemsByAttendeeId.clear(attendee.id);
  return freshAttendeeParent(ctx, attendee.id);
};

/**
 * Reverses issuing on a batch (`item.issue`): clears `issued_*` and records
 * `assigned_item.issue_undone`. Single (`rejectIneligible`) rejects a not-issued
 * row; grouped skips not-issued rows. Never deletes the row and never touches the
 * `check_ins` record (the two flows are independent).
 */
export const applyUndoIssueAssignedItems = async (
  ctx: GraphQLContext,
  args: { assignedItemIds: readonly string[]; rejectIneligible: boolean },
): Promise<ReturnType<typeof toAttendeeParent>> => {
  requireAuth(ctx);
  const { attendee, event, workspaceId, assignedItems } =
    await requireAssignedItemsForMutation(ctx, args.assignedItemIds);

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "item.issue",
  });
  assertEventEditable(event);

  const undoable = orderByCreatedAtThenId(
    assignedItems.filter(isIssueUndoable),
  );
  if (args.rejectIneligible && undoable.length < assignedItems.length) {
    throw new ApiError("INVALID_INPUT", "Assigned item is not issued");
  }
  if (undoable.length === 0) return toAttendeeParent(attendee);

  const actorUserId = ctx.user.id;
  const lookups = await buildAssignedItemActivityLookups(ctx.repos, {
    itemIds: undoable.map((row) => row.itemId),
    eventDateIds: undoable.map((row) => row.eventDateId),
    timezone: event.timezone,
  });
  const groupId = randomUUID();

  await ctx.db.transaction(async ({ repos }) => {
    const reverted = await repos.assignedItems.undoIssueByIds({
      ids: undoable.map((row) => row.id),
    });
    if (reverted.length > 0) {
      // Child-table write: move the attendee's offline-sync watermark with it.
      await repos.attendees.touch(attendee.id, { updatedBy: actorUserId });
    }
    const revertedIds = new Set(reverted.map((row) => row.id));
    for (const row of undoable) {
      if (!revertedIds.has(row.id)) continue;
      await recordAssignedItemIssueUndone(repos, {
        workspaceId,
        eventId: event.id,
        actorUserId,
        attendeeId: attendee.id,
        assignedItemId: row.id,
        itemId: row.itemId,
        itemName: lookups.itemNameFor(row.itemId),
        eventDateId: row.eventDateId,
        eventDateLabel: lookups.eventDateLabelFor(row.eventDateId),
        groupId,
      });
    }
  });

  ctx.loaders.assignedItemsByAttendeeId.clear(attendee.id);
  return freshAttendeeParent(ctx, attendee.id);
};
