import type { MutationResolvers } from "@generated/resolvers";
import { updateAttendeeRemarkInputSchema } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordAttendeeRemarkUpdated } from "../activity";
import { freshAttendeeParent } from "../helpers/fresh-attendee";
import {
  type AttendeeIdempotencyArgs,
  runWithAttendeeIdempotency,
  withAttendeeIdempotencyRace,
} from "../helpers/idempotency";
import { requireAttendeeRemarkForMutation } from "../helpers/references";

/**
 * Edits an attendee remark body (`attendee.remarks.manage`). The remark is resolved
 * by id first, then its owning attendee runs the shared ownership/permission/editable
 * chain. The body update, the attendee version bump (remarks ride the attendee's
 * offline-sync watermark), and the `attendee.remark_updated` activity commit in one
 * transaction; the body NEVER enters metadata (only the remark id). An optional
 * operation id prevents retrying a committed update from bumping the version or
 * recording duplicate activity.
 */
export const updateAttendeeRemarkResolver: NonNullable<
  MutationResolvers["updateAttendeeRemark"]
> = async (_parent, { remarkId, input }, ctx) => {
  requireAuth(ctx);
  const { attendee, event, workspaceId, remark } =
    await requireAttendeeRemarkForMutation(ctx, remarkId);

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "attendee.remarks.manage",
  });
  assertEventEditable(event);

  const parsed = parseInput(updateAttendeeRemarkInputSchema, input);
  const actorUserId = ctx.user.id;
  const idempotency: AttendeeIdempotencyArgs = {
    repos: ctx.repos,
    workspaceId,
    userId: actorUserId,
    clientOperationId: parsed.clientOperationId,
    operationType: "updateAttendeeRemark",
    payload: { remarkId, body: parsed.body },
  };

  const outcome = await withAttendeeIdempotencyRace(idempotency, () =>
    ctx.db.transaction(async ({ repos }) =>
      runWithAttendeeIdempotency({ ...idempotency, repos }, async () => {
        const locked = await repos.attendees.lockById(attendee.id);
        if (!locked || locked.deletedAt !== null) {
          throw new ApiError("NOT_FOUND", "Attendee not found");
        }
        await repos.attendeeRemarks.update({
          id: remark.id,
          body: parsed.body,
          updatedBy: actorUserId,
        });
        await repos.attendees.touch(locked.id, { updatedBy: actorUserId });
        await recordAttendeeRemarkUpdated(repos, {
          workspaceId,
          eventId: event.id,
          actorUserId,
          attendeeId: locked.id,
          remarkId: remark.id,
        });
        return { attendeeId: locked.id };
      }),
    ),
  );

  return freshAttendeeParent(ctx, outcome.attendeeId);
};
