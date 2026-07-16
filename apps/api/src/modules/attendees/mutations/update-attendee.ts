import type { MutationResolvers } from "@generated/resolvers";
import type { Attendee } from "@runsheet/database";
import { updateAttendeeInputSchema } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { publishWorkspaceRealtime } from "@/core/realtime/publish";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordAttendeeUpdated } from "../activity";
import { requireAttendeeForMutation } from "../helpers/access";
import {
  type AttendeeIdempotencyArgs,
  runWithAttendeeIdempotency,
  withAttendeeIdempotencyRace,
} from "../helpers/idempotency";
import { applyGuestlistMove } from "../helpers/move-guestlist";
import { applySetCustomFieldValues } from "../helpers/set-values";
import { toAttendeeParent } from "../mapper";
import { freshAttendeeParent } from "../helpers/fresh-attendee";
import { applyAttendeeDateChange } from "../updates/dates";
import { buildAttendeeUpdatePlan } from "../updates/patches";

/**
 * Patch-style attendee edit. Applies (in one transaction):
 * - `name`/`email` changes to the core row — recorded as `attendee.updated` with
 *   before/after metadata (`{ name: { old_display_value, new_display_value } }`,
 *   same for `email`); an explicit `null` email clears it. These core values are
 *   visible to anyone who can read the attendee, so they are not redacted.
 * - a `guestlistId` change via the shared guestlist-move semantics (records
 *   `attendee.moved_guestlist`).
 * - a `customFieldValues` change via the shared set-values semantics (records
 *   `attendee.custom_field_value_updated` per changed field).
 *
 * A true no-op (nothing actually changes) writes no row update and no activity.
 *
 * `expectedVersion` is an optimistic concurrency guard: a mismatch with the
 * attendee's current `version` rejects with CONFLICT (details.currentVersion). A
 * replayed `clientOperationId` returns the attendee without re-applying anything
 * — checked before the version guard, so retrying an applied update succeeds.
 */
export const updateAttendeeResolver: NonNullable<
  MutationResolvers["updateAttendee"]
> = async (_parent, { attendeeId, input }, ctx) => {
  requireAuth(ctx);
  const { attendee, event, workspaceId } = await requireAttendeeForMutation(
    ctx,
    attendeeId,
  );

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "attendee.update",
  });
  assertEventEditable(event);

  const parsed = parseInput(updateAttendeeInputSchema, input);
  const actorUserId = ctx.user.id;
  // The replay payload is the operation identity minus the dedupe key and the
  // concurrency guard, so a retry after conflict resolution hashes byte-stable.
  const { clientOperationId, expectedVersion, ...updateInput } = parsed;

  const hasRequestedChanges =
    parsed.name !== undefined ||
    parsed.email !== undefined ||
    parsed.guestlistId !== undefined ||
    parsed.customFieldValues !== undefined ||
    parsed.eventDateIds !== undefined;
  // Plain no-op (no dedupe key, no version guard): legacy behavior — no
  // transaction, no receipt, no activity.
  if (
    !hasRequestedChanges &&
    clientOperationId === undefined &&
    expectedVersion === undefined
  ) {
    return toAttendeeParent(attendee);
  }

  const idempotency: AttendeeIdempotencyArgs = {
    repos: ctx.repos,
    workspaceId,
    userId: actorUserId,
    clientOperationId,
    operationType: "updateAttendee",
    payload: { attendeeId, input: updateInput },
  };

  // Ref object (not a plain `let`): TS does not track assignments made inside
  // the transaction closure, so a captured local would stay narrowed to null.
  const applied: { current: Attendee | null } = { current: null };
  const outcome = await withAttendeeIdempotencyRace(idempotency, () =>
    ctx.db.transaction(async ({ repos }) =>
      runWithAttendeeIdempotency({ ...idempotency, repos }, async () => {
        const locked = await repos.attendees.lockById(attendee.id);
        if (!locked || locked.deletedAt !== null) {
          throw new ApiError("NOT_FOUND", "Attendee not found");
        }
        // Optimistic concurrency: reject a stale client before applying any
        // change. This runs only when no receipt matched, so a replay of an
        // already-applied update (whose version advanced) still succeeds.
        if (
          expectedVersion !== undefined &&
          locked.version !== expectedVersion
        ) {
          throw new ApiError("CONFLICT", "Attendee was changed elsewhere", {
            exposeDetails: true,
            details: {
              reason: "ATTENDEE_VERSION_MISMATCH",
              currentVersion: locked.version,
            },
          });
        }

        // Compute the patch from the locked row. Building it before the
        // transaction would make both the version guard and audit metadata
        // race with a concurrent writer.
        const plan = buildAttendeeUpdatePlan(locked, parsed);

        // A no-op with a dedupe key still records its receipt (after this
        // return), so a replayed no-op behaves identically.
        if (!plan.hasChanges) return { attendeeId: locked.id };

        let current = locked;

        if (plan.hasCorePatch) {
          current = await repos.attendees.update(current.id, {
            ...plan.corePatch,
            updatedBy: actorUserId,
          });
          await recordAttendeeUpdated(repos, {
            workspaceId,
            eventId: event.id,
            actorUserId,
            attendeeId: current.id,
            metadata: plan.updatedMetadata,
          });
        }

        if (plan.wantsMove && parsed.guestlistId !== undefined) {
          const moveResult = await applyGuestlistMove({
            repos,
            attendee: current,
            workspaceId,
            targetGuestlistId: parsed.guestlistId,
            actorUserId,
          });
          current = moveResult.attendee;
        }

        if (plan.wantsValues && parsed.customFieldValues !== undefined) {
          await applySetCustomFieldValues({
            repos,
            attendee: current,
            workspaceId,
            inputValues: parsed.customFieldValues,
            actorUserId,
          });
        }

        if (plan.wantsDates) {
          await applyAttendeeDateChange({
            repos,
            attendee: current,
            workspaceId,
            eventId: event.id,
            inputEventDateIds: parsed.eventDateIds,
            actorUserId,
          });
        }

        const committed = await repos.attendees.findById(current.id);
        if (!committed) throw new ApiError("NOT_FOUND", "Attendee not found");
        applied.current = committed;
        return { attendeeId: current.id };
      }),
    ),
  );

  // Best-effort realtime fan-out after the edit committed (never blocks). A
  // replayed or no-op call changed nothing now, so there is nothing to fan out.
  if (!outcome.replayed && applied.current !== null) {
    publishWorkspaceRealtime(ctx.realtime, {
      type: "attendee.updated",
      workspaceId,
      eventId: event.id,
      attendeeId: applied.current.id,
      actorUserId,
    });
    // The committed row is already in hand — no second read for the reply.
    return toAttendeeParent(applied.current);
  }

  return freshAttendeeParent(ctx, outcome.attendeeId);
};
