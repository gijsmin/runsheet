import type { MutationResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import { recomputeOverLimit } from "@/modules/billing/entitlements";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordAttendeeRestored } from "../activity";
import { requireAttendeeForMutation } from "../helpers/access";
import { toAttendeeParent } from "../mapper";

/**
 * Restores a soft-deleted attendee (clears `deleted_at`). Rejected when the
 * attendee's guestlist is deleted/archived or its event is deleted/archived
 * (spec 0029 §State Transitions): you cannot un-delete an attendee back into a
 * dead guestlist or a non-editable event. Idempotent: restoring a non-deleted
 * attendee returns the row and records no activity.
 */
export const restoreAttendeeResolver: NonNullable<
  MutationResolvers["restoreAttendee"]
> = async (_parent, { attendeeId }, ctx) => {
  requireAuth(ctx);
  const { attendee, event, workspaceId } = await requireAttendeeForMutation(
    ctx,
    attendeeId,
    { includeDeleted: true },
  );

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "attendee.restore",
  });
  // Rejects a deleted/archived event before any write.
  assertEventEditable(event);

  if (attendee.deletedAt === null) {
    return toAttendeeParent(attendee);
  }

  const guestlist = await ctx.repos.guestlists.findById(attendee.guestlistId);
  if (
    !guestlist ||
    guestlist.deletedAt !== null ||
    guestlist.status !== "active"
  ) {
    throw new ApiError(
      "CONFLICT",
      "This attendee's guestlist is no longer available, so it cannot be restored.",
    );
  }

  const restored = await ctx.db.transaction(async ({ repos }) => {
    const row = await repos.attendees.restore({
      id: attendee.id,
      updatedByUserId: ctx.user.id,
    });
    await recordAttendeeRestored(repos, {
      workspaceId,
      eventId: event.id,
      actorUserId: ctx.user.id,
      attendeeId: attendee.id,
    });
    // Restoring re-adds the attendee to the active count, so recompute can
    // re-enter the over-limit state. The idempotent no-op above returns early,
    // so this only runs on an actual restore.
    await recomputeOverLimit(repos, workspaceId);
    return row;
  });

  return toAttendeeParent(restored);
};
