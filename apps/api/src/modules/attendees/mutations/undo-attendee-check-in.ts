import type { MutationResolvers } from "@generated/resolvers";
import { undoAttendeeCheckInArgsSchema } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordCheckInUndone } from "../activity";
import { requireAttendeeForMutation } from "../helpers/access";
import {
  type AttendeeIdempotencyArgs,
  runWithAttendeeIdempotency,
  withAttendeeIdempotencyRace,
} from "../helpers/idempotency";
import { toAttendeeParent } from "../mapper";

/**
 * Undoes an attendee's active check-in for `eventDateId` (`checkin.undo`; omit
 * for the date-less check-in): sets `undone_at` / `undone_by_*` and records
 * `checkin.undone`, preserving the row (re-check-in later creates a new active
 * record). Each date is undone independently. Idempotent — a double-undo / no
 * matching active record is a no-op with no duplicate activity. Never clears any
 * `issued_*` state (check-in and issuing are independent). The attendee is
 * row-locked so the undo is consistent with a concurrent check-in. A
 * `clientOperationId` records a replay receipt — undo is already idempotent, the
 * receipt just makes the replay explicit.
 */
export const undoAttendeeCheckInResolver: NonNullable<
  MutationResolvers["undoAttendeeCheckIn"]
> = async (_parent, { attendeeId, eventDateId, clientOperationId }, ctx) => {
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

  // Same-event boundary, symmetric with check-in: reject a foreign event date so
  // a wrong/garbage id surfaces as INVALID_INPUT instead of a silent no-op that
  // would mask a client wiring mistake.
  if (eventDateId) {
    const date = await ctx.repos.eventDates.findById(eventDateId);
    if (
      !date ||
      date.eventId !== event.id ||
      date.workspaceId !== workspaceId
    ) {
      throw new ApiError(
        "INVALID_INPUT",
        "Event date is not part of this event",
        {
          path: ["eventDateId"],
        },
      );
    }
  }

  const actorUserId = ctx.user.id;
  const parsedArgs = parseInput(undoAttendeeCheckInArgsSchema, {
    clientOperationId,
  });
  const idempotency: AttendeeIdempotencyArgs = {
    repos: ctx.repos,
    workspaceId,
    userId: actorUserId,
    clientOperationId: parsedArgs.clientOperationId,
    operationType: "undoAttendeeCheckIn",
    payload: { attendeeId, eventDateId: eventDateId ?? null },
  };

  const outcome = await withAttendeeIdempotencyRace(idempotency, () =>
    ctx.db.transaction(async ({ repos }) =>
      runWithAttendeeIdempotency({ ...idempotency, repos }, async () => {
        const locked = await repos.attendees.lockById(attendee.id);
        if (!locked || locked.deletedAt !== null) {
          throw new ApiError("NOT_FOUND", "Attendee not found");
        }
        const undone = await repos.checkIns.undoActiveByAttendeeIdAndDate({
          attendeeId: locked.id,
          eventDateId: eventDateId ?? null,
          undoneByActorType: "user",
          undoneByActorId: actorUserId,
        });
        if (undone) {
          // Only a real undo moves the offline-sync watermark; the idempotent
          // no-op path stays silent (no version bump, no activity).
          await repos.attendees.touch(locked.id, { updatedBy: actorUserId });
          await recordCheckInUndone(repos, {
            workspaceId,
            eventId: event.id,
            actorUserId,
            attendeeId: locked.id,
            checkInId: undone.id,
          });
        }
        return { attendeeId: locked.id };
      }),
    ),
  );

  const current = await ctx.repos.attendees.findById(outcome.attendeeId);
  if (!current) throw new ApiError("NOT_FOUND", "Attendee not found");
  return toAttendeeParent(current);
};
