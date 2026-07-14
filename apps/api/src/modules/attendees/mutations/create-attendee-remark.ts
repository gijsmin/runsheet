import type { MutationResolvers } from "@generated/resolvers";
import { createAttendeeRemarkInputSchema } from "@runsheet/validation";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordAttendeeRemarkAdded } from "../activity";
import { requireAttendeeForMutation } from "../helpers/access";
import { freshAttendeeParent } from "../helpers/fresh-attendee";
import {
  type AttendeeIdempotencyArgs,
  runWithAttendeeIdempotency,
  withAttendeeIdempotencyRace,
} from "../helpers/idempotency";

/**
 * Adds a free-text remark to an attendee (`attendee.remarks.manage`). The body is
 * trimmed and 1-4000 chars. The remark row, the attendee version bump (remarks
 * ride the attendee's offline-sync watermark), and its `attendee.remark_added`
 * activity commit in one transaction; the body NEVER enters activity metadata
 * (only the remark id), per spec 0029 §Activity Log.
 *
 * Creating a remark is the one remark write that duplicates on a blind replay,
 * so an optional `clientOperationId` runs it exactly once per (workspace, id) —
 * a replay returns the attendee without a second remark.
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
  const actorUserId = ctx.user.id;

  const idempotency: AttendeeIdempotencyArgs = {
    repos: ctx.repos,
    workspaceId,
    userId: actorUserId,
    clientOperationId: parsed.clientOperationId,
    operationType: "createAttendeeRemark",
    payload: { attendeeId, body: parsed.body },
  };

  const outcome = await withAttendeeIdempotencyRace(idempotency, () =>
    ctx.db.transaction(async ({ repos }) =>
      runWithAttendeeIdempotency({ ...idempotency, repos }, async () => {
        const remark = await repos.attendeeRemarks.create({
          workspaceId,
          eventId: event.id,
          attendeeId: attendee.id,
          body: parsed.body,
          createdBy: actorUserId,
          updatedBy: actorUserId,
        });
        // Child-table write: move the attendee's offline-sync watermark with it.
        await repos.attendees.touch(attendee.id, { updatedBy: actorUserId });
        await recordAttendeeRemarkAdded(repos, {
          workspaceId,
          eventId: event.id,
          actorUserId,
          attendeeId: attendee.id,
          remarkId: remark.id,
        });
        return { attendeeId: attendee.id };
      }),
    ),
  );

  return freshAttendeeParent(ctx, outcome.attendeeId);
};
