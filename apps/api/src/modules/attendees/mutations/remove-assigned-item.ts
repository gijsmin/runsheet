import { randomUUID } from "node:crypto";
import type { MutationResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordAssignedItemRemoved } from "../activity";
import { buildAssignedItemActivityLookups } from "../helpers/assigned-item-activity-meta";
import { freshAttendeeParent } from "../helpers/fresh-attendee";
import { requireAssignedItemForMutation } from "../helpers/references";

/**
 * Removes an assigned item (`item.assign`; soft-delete, sets `deleted_at`). The
 * assigned item is resolved by id first, then its owning attendee runs the shared
 * ownership/permission/editable chain. An already-removed (soft-deleted) row is
 * treated as missing (`NOT_FOUND`) by the resolver helper. Issued copies are
 * locked (0035) — like revoke, removal requires undoing the issue first. The
 * soft-delete and `assigned_item.removed` activity commit in one transaction.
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

  if (assignedItem.issuedAt !== null) {
    throw new ApiError(
      "ASSIGNED_ITEM_INVALID_TRANSITION",
      "Cannot remove an issued assigned item; undo the issue first",
    );
  }

  // Snapshot the item/date label before the soft-delete; a single removal is its
  // own group (group of 1).
  const lookups = await buildAssignedItemActivityLookups(ctx.repos, {
    itemIds: [assignedItem.itemId],
    eventDateIds: [assignedItem.eventDateId],
    timezone: event.timezone,
  });
  const groupId = randomUUID();

  await ctx.db.transaction(async ({ repos }) => {
    await repos.assignedItems.softDelete({ id: assignedItem.id });
    // Child-table write: move the attendee's offline-sync watermark with it.
    await repos.attendees.touch(attendee.id, { updatedBy: ctx.user.id });
    await recordAssignedItemRemoved(repos, {
      workspaceId,
      eventId: event.id,
      actorUserId: ctx.user.id,
      attendeeId: attendee.id,
      assignedItemId: assignedItem.id,
      itemId: assignedItem.itemId,
      itemName: lookups.itemNameFor(assignedItem.itemId),
      eventDateId: assignedItem.eventDateId,
      eventDateLabel: lookups.eventDateLabelFor(assignedItem.eventDateId),
      groupId,
    });
  });

  ctx.loaders.assignedItemsByAttendeeId.clear(attendee.id);
  return freshAttendeeParent(ctx, attendee.id);
};
