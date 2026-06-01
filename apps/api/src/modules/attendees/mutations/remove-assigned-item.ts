import type { MutationResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordAssignedItemRemoved } from "../activity";
import { requireAssignedItemForMutation } from "../helpers/references";
import { toAttendeeParent } from "../mapper";

/**
 * Removes an assigned item (`item.assign`; soft-delete, sets `deleted_at`). The
 * assigned item is resolved by id first, then its owning attendee runs the shared
 * ownership/permission/editable chain. An already-removed (soft-deleted) row is
 * treated as missing (`NOT_FOUND`) by the resolver helper.
 *
 * Foundation slice: there is no issuing path, so no issued-state guard exists yet
 * — removal is the only lifecycle action besides creation. The soft-delete and
 * `assigned_item.removed` activity commit in one transaction.
 */
export const removeAssignedItemResolver: NonNullable<
  MutationResolvers["removeAssignedItem"]
> = async (_parent, { assignedItemId }, ctx) => {
  requireAuth(ctx);
  const { attendee, event, workspaceId, assignedItem } =
    await requireAssignedItemForMutation(ctx, assignedItemId);

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "item.assign",
  });
  assertEventEditable(event);

  await ctx.db.transaction(async ({ repos }) => {
    await repos.assignedItems.softDelete({ id: assignedItem.id });
    await recordAssignedItemRemoved(repos, {
      workspaceId,
      eventId: event.id,
      actorUserId: ctx.user.id,
      attendeeId: attendee.id,
      assignedItemId: assignedItem.id,
      itemId: assignedItem.itemId,
    });
  });

  return toAttendeeParent(attendee);
};
