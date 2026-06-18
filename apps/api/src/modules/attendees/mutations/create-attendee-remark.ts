import type { MutationResolvers } from "@generated/resolvers";
import { createAttendeeRemarkInputSchema } from "@runsheet/validation";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordAttendeeRemarkAdded } from "../activity";
import { requireAttendeeForMutation } from "../helpers/access";
import { toAttendeeParent } from "../mapper";

/**
 * Adds a free-text remark to an attendee (`attendee.remarks.manage`). The body is
 * trimmed and 1-4000 chars. The remark row and its `attendee.remark_added` activity
 * commit in one transaction; the body NEVER enters activity metadata (only the
 * remark id), per spec 0029 §Activity Log.
 */
export const createAttendeeRemarkResolver: NonNullable<
  MutationResolvers["createAttendeeRemark"]
> = async (_parent, { attendeeId, input }, ctx) => {
  requireAuth(ctx);
  const { attendee, event, workspaceId } = await requireAttendeeForMutation(
    ctx,
    attendeeId,
  );

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "attendee.remarks.manage",
  });
  assertEventEditable(event);

  const parsed = parseInput(createAttendeeRemarkInputSchema, input);

  await ctx.db.transaction(async ({ repos }) => {
    const remark = await repos.attendeeRemarks.create({
      workspaceId,
      eventId: event.id,
      attendeeId: attendee.id,
      body: parsed.body,
      createdByUserId: ctx.user.id,
      updatedByUserId: ctx.user.id,
    });
    await recordAttendeeRemarkAdded(repos, {
      workspaceId,
      eventId: event.id,
      actorUserId: ctx.user.id,
      attendeeId: attendee.id,
      remarkId: remark.id,
    });
  });

  return toAttendeeParent(attendee);
};
