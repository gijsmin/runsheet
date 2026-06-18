import type { MutationResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordCheckInUndone } from "../activity";
import { requireAttendeeForMutation } from "../helpers/access";
import { toAttendeeParent } from "../mapper";

/**
 * Undoes an attendee's active check-in (`checkin.undo`): sets `undone_at` /
 * `undone_by_*` and records `checkin.undone`, preserving the row (re-check-in
 * later creates a new active record). Idempotent — a double-undo / no-active
 * record is a no-op with no duplicate activity. Never clears any `issued_*`
 * state (check-in and issuing are independent). The attendee is row-locked so
 * the undo is consistent with a concurrent check-in.
 */
export const undoAttendeeCheckInResolver: NonNullable<
  MutationResolvers["undoAttendeeCheckIn"]
> = async (_parent, { attendeeId }, ctx) => {
  requireAuth(ctx);
  const { attendee, event, workspaceId } = await requireAttendeeForMutation(
    ctx,
    attendeeId,
  );

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "checkin.undo",
  });
  assertEventEditable(event);

  const actorUserId = ctx.user.id;

  await ctx.db.transaction(async ({ repos }) => {
    const locked = await repos.attendees.lockById(attendee.id);
    if (!locked || locked.deletedAt !== null) {
      throw new ApiError("NOT_FOUND", "Attendee not found");
    }
    const undone = await repos.checkIns.undoActiveByAttendeeId({
      attendeeId: locked.id,
      undoneByActorType: "user",
      undoneByActorId: actorUserId,
    });
    if (undone) {
      await recordCheckInUndone(repos, {
        workspaceId,
        eventId: event.id,
        actorUserId,
        attendeeId: locked.id,
        checkInId: undone.id,
      });
    }
  });

  return toAttendeeParent(attendee);
};
