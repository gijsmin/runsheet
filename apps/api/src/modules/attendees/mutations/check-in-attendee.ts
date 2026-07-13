import type { MutationResolvers } from "@generated/resolvers";
import { checkInAttendeeInputSchema } from "@runsheet/validation";
import { mapUniqueViolation } from "@/core/db/errors";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { publishWorkspaceRealtime } from "@/core/realtime/publish";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordCheckInPerformed } from "../activity";
import { requireAttendeeForMutation } from "../helpers/access";
import {
  type AttendeeIdempotencyArgs,
  type AttendeeIdempotencyOutcome,
  runWithAttendeeIdempotency,
  withAttendeeIdempotencyRace,
} from "../helpers/idempotency";
import { toAttendeeParent } from "../mapper";

/**
 * Performs a check-in (`checkin.perform`). The attendee must be Approved (Pending
 * / Declined are rejected) and must not already be checked in *for the given
 * date* — each date is checked in independently. The one-active-check-in-per-date
 * invariant is enforced two ways: a row lock on the attendee + an under-lock
 * pre-check that throws a named `CONFLICT`, and the partial unique indexes as the
 * race backstop (a concurrent insert that slips the lock surfaces as a unique
 * violation, mapped here to `CONFLICT`, never a 500). The optional `event_date_id`
 * must belong to the attendee's own event. The check-in row + `checkin.performed`
 * activity commit in one transaction.
 *
 * A replayed `clientOperationId` returns the attendee without a second check-in
 * row and without the already-checked-in CONFLICT; a genuine duplicate check-in
 * (different or absent operation id) keeps that CONFLICT.
 */
export const checkInAttendeeResolver: NonNullable<
  MutationResolvers["checkInAttendee"]
> = async (_parent, { attendeeId, input }, ctx) => {
  requireAuth(ctx);
  const { attendee, event, workspaceId } = await requireAttendeeForMutation(
    ctx,
    attendeeId,
  );

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "checkin.perform",
  });
  assertEventEditable(event);

  const parsed = parseInput(checkInAttendeeInputSchema, input);
  const eventDateId = parsed.eventDateId ?? null;
  const actorUserId = ctx.user.id;

  // Same-event boundary: the FK to event_dates cannot express "same event as the
  // attendee", so validate it here.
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

  const idempotency: AttendeeIdempotencyArgs = {
    repos: ctx.repos,
    workspaceId,
    userId: actorUserId,
    clientOperationId: parsed.clientOperationId,
    operationType: "checkInAttendee",
    payload: { attendeeId, eventDateId },
  };

  let outcome: AttendeeIdempotencyOutcome;
  try {
    // The idempotency race wrapper sits inside this catch so a lost receipt
    // race resolves to a replay before the generic unique-violation mapping.
    outcome = await withAttendeeIdempotencyRace(idempotency, () =>
      ctx.db.transaction(async ({ repos }) =>
        runWithAttendeeIdempotency({ ...idempotency, repos }, async () => {
          const locked = await repos.attendees.lockById(attendee.id);
          if (!locked || locked.deletedAt !== null) {
            throw new ApiError("NOT_FOUND", "Attendee not found");
          }
          if (locked.status !== "approved") {
            throw new ApiError(
              "INVALID_INPUT",
              "Only approved attendees can be checked in",
              { details: { status: locked.status } },
            );
          }
          const active = await repos.checkIns.findActiveByAttendeeIdAndDate(
            locked.id,
            eventDateId,
          );
          if (active) {
            throw new ApiError(
              "CONFLICT",
              "Attendee is already checked in for this date",
              {
                exposeDetails: true,
                details: { reason: "ALREADY_CHECKED_IN" },
              },
            );
          }
          const created = await repos.checkIns.create({
            workspaceId,
            eventId: event.id,
            attendeeId: locked.id,
            eventDateId,
            checkedInByActorType: "user",
            checkedInByActorId: actorUserId,
          });
          // Child-table write: move the attendee's offline-sync watermark with it.
          await repos.attendees.touch(locked.id, { updatedBy: actorUserId });
          await recordCheckInPerformed(repos, {
            workspaceId,
            eventId: event.id,
            actorUserId,
            attendeeId: locked.id,
            checkInId: created.id,
            eventDateId,
          });
          return { attendeeId: locked.id };
        }),
      ),
    );
  } catch (err) {
    // Race backstop: the partial unique index turns a concurrent active insert
    // into a unique violation; surface it as the same named CONFLICT.
    const mapped = mapUniqueViolation(err, {
      code: "CONFLICT",
      message: "Attendee is already checked in for this date",
      exposeDetails: true,
      details: { reason: "ALREADY_CHECKED_IN" },
    });
    if (mapped) throw mapped;
    throw err;
  }

  // Best-effort realtime fan-out after the check-in committed (never blocks).
  // A replay committed nothing now — the original call already fanned out.
  if (!outcome.replayed) {
    publishWorkspaceRealtime(ctx.realtime, {
      type: "attendee.checked_in",
      workspaceId,
      eventId: event.id,
      attendeeId: attendee.id,
      actorUserId,
    });
  }

  const current = await ctx.repos.attendees.findById(outcome.attendeeId);
  if (!current) throw new ApiError("NOT_FOUND", "Attendee not found");
  return toAttendeeParent(current);
};
