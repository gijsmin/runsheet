import type { MutationResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordAttendeeApproved } from "../activity";
import { requireAttendeeForMutation } from "../helpers/access";
import { toAttendeeParent } from "../mapper";

/**
 * Approves an attendee. Idempotent: re-approving an already-`approved` attendee
 * returns the row and records no duplicate activity. Otherwise transitions to
 * `approved` and records `attendee.approved` with the status delta.
 */
export const approveAttendeeResolver: NonNullable<
  MutationResolvers["approveAttendee"]
> = async (_parent, { attendeeId }, ctx) => {
  requireAuth(ctx);
  const { attendee, event, workspaceId } = await requireAttendeeForMutation(
    ctx,
    attendeeId,
  );

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "attendee.approve",
  });
  assertEventEditable(event);

  if (attendee.status === "approved") {
    return toAttendeeParent(attendee);
  }

  const updated = await ctx.db.transaction(async ({ repos }) => {
    const row = await repos.attendees.update(attendee.id, {
      status: "approved",
      updatedByUserId: ctx.user.id,
    });
    await recordAttendeeApproved(repos, {
      workspaceId,
      eventId: event.id,
      actorUserId: ctx.user.id,
      attendeeId: attendee.id,
      fromStatus: attendee.status,
      toStatus: row.status,
    });
    return row;
  });

  return toAttendeeParent(updated);
};
