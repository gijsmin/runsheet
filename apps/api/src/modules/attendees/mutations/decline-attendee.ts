import type { MutationResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordAttendeeDeclined } from "../activity";
import { requireAttendeeForMutation } from "../helpers/access";
import { toAttendeeParent } from "../mapper";

/**
 * Declines an attendee. Idempotent: re-declining an already-`declined` attendee
 * returns the row and records no duplicate activity. Otherwise transitions to
 * `declined` and records `attendee.declined` with the status delta.
 */
export const declineAttendeeResolver: NonNullable<
  MutationResolvers["declineAttendee"]
> = async (_parent, { attendeeId }, ctx) => {
  requireAuth(ctx);
  const { attendee, event, workspaceId } = await requireAttendeeForMutation(
    ctx,
    attendeeId,
  );

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "attendee.decline",
  });
  assertEventEditable(event);

  if (attendee.status === "declined") {
    return toAttendeeParent(attendee);
  }

  const updated = await ctx.db.transaction(async ({ repos }) => {
    const row = await repos.attendees.update(attendee.id, {
      status: "declined",
      updatedByUserId: ctx.user.id,
    });
    await recordAttendeeDeclined(repos, {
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
