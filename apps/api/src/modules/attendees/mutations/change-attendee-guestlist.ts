import type { MutationResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { requireAttendeeForMutation } from "../helpers/access";
import { applyGuestlistMove } from "../helpers/move-guestlist";
import { toAttendeeParent } from "../mapper";

/**
 * Moves an attendee to another guestlist in the same event. Preserves
 * `display_number` and all custom-field values (values for fields absent on the
 * target stay hidden, not deleted) and rejects the move when the target's
 * required active fields would be unsatisfied. Records `attendee.moved_guestlist`.
 */
export const changeAttendeeGuestlistResolver: NonNullable<
  MutationResolvers["changeAttendeeGuestlist"]
> = async (_parent, { attendeeId, guestlistId }, ctx) => {
  requireAuth(ctx);
  const { attendee, event, workspaceId } = await requireAttendeeForMutation(
    ctx,
    attendeeId,
  );

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "attendee.change_guestlist",
  });
  assertEventEditable(event);

  const result = await ctx.db.transaction(async ({ repos }) =>
    applyGuestlistMove({
      repos,
      attendee,
      workspaceId,
      targetGuestlistId: guestlistId,
      actorUserId: ctx.user.id,
    }),
  );

  return toAttendeeParent(result.attendee);
};
