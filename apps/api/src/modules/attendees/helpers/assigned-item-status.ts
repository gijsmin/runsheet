import { randomUUID } from "node:crypto";
import type { AssignedItemStatus, Repositories } from "@runsheet/database";
import type { GraphQLContext } from "@/core/graphql/context";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { toAttendeeParent } from "../mapper";
import { buildAssignedItemActivityLookups } from "./assigned-item-activity-meta";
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
 * editable, then sets the status and writes one activity row per item inside a
 * single transaction. Clears the per-request assigned-items loader cache so the
 * returned attendee re-resolves the fresh statuses.
 *
 * The frontend only ever sends the eligible ids for an action, but this stays
 * correct for any non-deleted subset.
 */
export const applyAssignedItemsStatus = async (
  ctx: GraphQLContext,
  args: {
    assignedItemIds: readonly string[];
    status: AssignedItemStatus;
    record: RecordStatusActivity;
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

  const ids = assignedItems.map((row) => row.id);
  const actorUserId = ctx.user.id;

  // Item/date snapshots for the batch (two id-batched reads), plus one group id
  // shared by every row in this status operation so the frontend collapses them.
  const lookups = await buildAssignedItemActivityLookups(ctx.repos, {
    itemIds: assignedItems.map((row) => row.itemId),
    eventDateIds: assignedItems.map((row) => row.eventDateId),
    timezone: event.timezone,
  });
  const groupId = randomUUID();

  await ctx.db.transaction(async ({ repos }) => {
    await repos.assignedItems.updateStatusByIds({ ids, status: args.status });
    for (const item of assignedItems) {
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

  // The loader may already have this attendee's pre-mutation rows cached for the
  // current request; clear it so the mutation response reflects the new statuses.
  ctx.loaders.assignedItemsByAttendeeId.clear(attendee.id);

  return toAttendeeParent(attendee);
};
