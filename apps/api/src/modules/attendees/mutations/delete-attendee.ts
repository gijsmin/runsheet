import type { MutationResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import { recomputeOverLimit } from "@/modules/billing/entitlements";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordAttendeeDeleted } from "../activity";
import { requireAttendeeForMutation } from "../helpers/access";
import { isAttendeeSoftDeletable } from "../helpers/delete-eligibility";
import { toAttendeeParent } from "../mapper";

/**
 * Soft-deletes an attendee (sets `deleted_at`; the row is preserved). Allowed
 * ONLY for an attendee with no meaningful history (spec 0029 §State Transitions /
 * §Validation Rules): no activity beyond `attendee.created` and no non-deleted
 * assigned items. An attendee with history must be Declined instead — the guard
 * rejects with a product-facing `CONFLICT` directing the user to Decline.
 */
export const deleteAttendeeResolver: NonNullable<
  MutationResolvers["deleteAttendee"]
> = async (_parent, { attendeeId }, ctx) => {
  requireAuth(ctx);
  const { attendee, event, workspaceId } = await requireAttendeeForMutation(
    ctx,
    attendeeId,
  );

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "attendee.delete",
  });
  assertEventEditable(event);

  const actorUserId = ctx.user.id;

  const deleted = await ctx.db.transaction(async ({ repos }) => {
    const locked = await repos.attendees.lockById(attendee.id);
    if (!locked || locked.deletedAt !== null) {
      throw new ApiError("NOT_FOUND", "Attendee not found");
    }
    const [historyCount, assignedItems] = await Promise.all([
      repos.activityLog.countByTargetExcludingTypes({
        workspaceId,
        eventId: event.id,
        targetType: "attendee",
        targetId: attendee.id,
        excludeTypes: ["attendee.created"],
      }),
      repos.assignedItems.listByAttendeeIds({ attendeeIds: [attendee.id] }),
    ]);

    if (
      !isAttendeeSoftDeletable({
        nonCreationActivityCount: historyCount,
        activeAssignedItemCount: assignedItems.length,
      })
    ) {
      throw new ApiError(
        "CONFLICT",
        "This attendee has history and cannot be deleted. Decline the attendee instead.",
      );
    }

    const row = await repos.attendees.softDelete({
      id: attendee.id,
      updatedByUserId: actorUserId,
    });
    await recordAttendeeDeleted(repos, {
      workspaceId,
      eventId: event.id,
      actorUserId,
      attendeeId: attendee.id,
    });
    // Count-decreasing path: recompute so a delete that drops usage back under
    // the plan limit clears the over-limit flag instead of leaving it stale.
    await recomputeOverLimit(repos, workspaceId);
    return row;
  });

  return toAttendeeParent(deleted);
};
