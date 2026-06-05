import type { MutationResolvers } from "@generated/resolvers";
import { updateAttendeeRemarkInputSchema } from "@runsheet/validation";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordAttendeeRemarkUpdated } from "../activity";
import { requireAttendeeRemarkForMutation } from "../helpers/references";
import { toAttendeeParent } from "../mapper";

/**
 * Edits an attendee note body (`attendee.remarks.manage`). The note is resolved by
 * id first, then its owning attendee runs the shared ownership/permission/editable
 * chain. The body update and `attendee.remark_updated` activity commit in one
 * transaction; the body NEVER enters metadata (only the note id).
 */
export const updateAttendeeRemarkResolver: NonNullable<
  MutationResolvers["updateAttendeeRemark"]
> = async (_parent, { remarkId, input }, ctx) => {
  requireAuth(ctx);
  const { attendee, event, workspaceId, note } =
    await requireAttendeeRemarkForMutation(ctx, remarkId);

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "attendee.remarks.manage",
  });
  assertEventEditable(event);

  const parsed = parseInput(updateAttendeeRemarkInputSchema, input);

  await ctx.db.transaction(async ({ repos }) => {
    await repos.attendeeRemarks.update({
      id: note.id,
      body: parsed.body,
      updatedByUserId: ctx.user.id,
    });
    await recordAttendeeRemarkUpdated(repos, {
      workspaceId,
      eventId: event.id,
      actorUserId: ctx.user.id,
      attendeeId: attendee.id,
      remarkId: note.id,
    });
  });

  return toAttendeeParent(attendee);
};
