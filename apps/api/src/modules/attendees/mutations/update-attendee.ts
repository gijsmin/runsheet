import type { MutationResolvers } from "@generated/resolvers";
import type {
  AssignedItemStatus,
  Attendee,
  Repositories,
} from "@runsheet/database";
import { updateAttendeeInputSchema } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { publishWorkspaceRealtime } from "@/core/realtime/publish";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import {
  type AttendeeUpdateActivityMetadata,
  recordAttendeeDatesUpdated,
  recordAttendeeUpdated,
} from "../activity";
import { requireAttendeeForMutation } from "../helpers/access";
import {
  orderEventDateIds,
  removedEventDateIds,
  resolveAttendeeEventDateIds,
  sameEventDateIdSet,
} from "../helpers/attendee-dates";
import {
  type AttendeeIdempotencyArgs,
  runWithAttendeeIdempotency,
  withAttendeeIdempotencyRace,
} from "../helpers/idempotency";
import { applyGuestlistMove } from "../helpers/move-guestlist";
import { applySetCustomFieldValues } from "../helpers/set-values";
import { toAttendeeParent } from "../mapper";

type AttendeeCorePatch = Pick<
  Parameters<Repositories["attendees"]["update"]>[1],
  "name" | "email"
>;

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

  // Build the core (name/email) patch + its before/after metadata, skipping
  // unchanged fields so a resubmitted value is a no-op.
  const corePatch: AttendeeCorePatch = {};
  const updatedMetadata: AttendeeUpdateActivityMetadata = {};
  if (parsed.name !== undefined && parsed.name !== attendee.name) {
    corePatch.name = parsed.name;
    updatedMetadata.name = {
      old_display_value: attendee.name,
      new_display_value: parsed.name,
    };
  }
  if (parsed.email !== undefined) {
    const nextEmail = parsed.email; // string | null (explicit null clears)
    if (nextEmail !== attendee.email) {
      corePatch.email = nextEmail;
      updatedMetadata.email = {
        old_display_value: attendee.email,
        new_display_value: nextEmail,
      };
    }
  }
  const hasCorePatch = Object.keys(corePatch).length > 0;
  const wantsMove =
    parsed.guestlistId !== undefined &&
    parsed.guestlistId !== attendee.guestlistId;
  const wantsValues = parsed.customFieldValues !== undefined;
  // Omitted eventDateIds leaves dates unchanged; an explicit value (incl. []) is
  // a set request resolved + diffed inside the transaction.
  const wantsDates = parsed.eventDateIds !== undefined;

  const hasChanges = hasCorePatch || wantsMove || wantsValues || wantsDates;
  // Plain no-op (no dedupe key, no version guard): legacy behavior — no
  // transaction, no receipt, no activity.
  if (
    !hasChanges &&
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
        // Optimistic concurrency: reject a stale client before applying any
        // change. This runs only when no receipt matched, so a replay of an
        // already-applied update (whose version advanced) still succeeds.
        if (
          expectedVersion !== undefined &&
          attendee.version !== expectedVersion
        ) {
          throw new ApiError("CONFLICT", "Attendee was changed elsewhere", {
            exposeDetails: true,
            details: { currentVersion: attendee.version },
          });
        }
        // A no-op with a dedupe key still records its receipt (after this
        // return), so a replayed no-op behaves identically.
        if (!hasChanges) return { attendeeId: attendee.id };

        let current = attendee;

        if (hasCorePatch) {
          current = await repos.attendees.update(current.id, {
            ...corePatch,
            updatedBy: actorUserId,
          });
          await recordAttendeeUpdated(repos, {
            workspaceId,
            eventId: event.id,
            actorUserId,
            attendeeId: current.id,
            metadata: updatedMetadata,
          });
        }

        if (wantsMove && parsed.guestlistId !== undefined) {
          const moveResult = await applyGuestlistMove({
            repos,
            attendee: current,
            workspaceId,
            targetGuestlistId: parsed.guestlistId,
            actorUserId,
          });
          current = moveResult.attendee;
        }

        if (wantsValues && parsed.customFieldValues !== undefined) {
          await applySetCustomFieldValues({
            repos,
            attendee: current,
            workspaceId,
            inputValues: parsed.customFieldValues,
            actorUserId,
          });
        }

        if (wantsDates) {
          await applyAttendeeDateChange({
            repos,
            attendee: current,
            workspaceId,
            eventId: event.id,
            inputEventDateIds: parsed.eventDateIds,
            actorUserId,
          });
        }

        applied.current = current;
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
  }

  return toAttendeeParent(applied.current ?? attendee);
};

/**
 * Replaces the attendee's selected event dates inside the edit transaction.
 * Resolves the target set (count rule + same-event validation), short-circuits a
 * set-equal no-op, blocks removing a date that still has active assigned items,
 * then persists and records `attendee.dates_updated`.
 */
async function applyAttendeeDateChange(args: {
  repos: Repositories;
  attendee: Attendee;
  workspaceId: string;
  eventId: string;
  inputEventDateIds: readonly string[] | undefined;
  actorUserId: string;
}): Promise<void> {
  const { repos, attendee } = args;
  const eventDates = await repos.eventDates.listForEvent(args.eventId);
  const target = resolveAttendeeEventDateIds({
    eventDates,
    inputEventDateIds: args.inputEventDateIds,
  });
  const currentIds = (
    await repos.attendeeDates.listByAttendeeIds({ attendeeIds: [attendee.id] })
  ).map((link) => link.eventDateId);
  if (sameEventDateIdSet(currentIds, target)) return;

  const removed = removedEventDateIds(currentIds, target);
  if (removed.length > 0) {
    await assertNoAssignedItemsOnRemovedDates(repos, attendee.id, removed);
  }

  await repos.attendeeDates.replaceForAttendee({
    workspaceId: args.workspaceId,
    attendeeId: attendee.id,
    eventDateIds: target,
  });
  // Child-table write: move the attendee's offline-sync watermark with it.
  await repos.attendees.touch(attendee.id, { updatedBy: args.actorUserId });
  await recordAttendeeDatesUpdated(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorUserId: args.actorUserId,
    attendeeId: attendee.id,
    // `target` is already canonical; order `from` the same way so the audit
    // entry compares two consistently-sorted sets.
    fromEventDateIds: orderEventDateIds(eventDates, currentIds),
    toEventDateIds: target,
  });
}

// Revoked/declined assignments no longer pin a date, so only pending/approved
// ("active") items block its removal.
const ACTIVE_ASSIGNED_ITEM_STATUSES: ReadonlySet<AssignedItemStatus> = new Set([
  "pending",
  "approved",
]);

/**
 * Blocks a date removal that would orphan active assigned items pinned to that
 * date. Surfaces the conflicting item/date pairs (with item names) so the
 * operator removes those items first — assignments are never silently revoked.
 */
async function assertNoAssignedItemsOnRemovedDates(
  repos: Repositories,
  attendeeId: string,
  removed: readonly string[],
): Promise<void> {
  const removedSet = new Set(removed);
  const assigned = await repos.assignedItems.listByAttendeeIds({
    attendeeIds: [attendeeId],
  });
  const conflicts = assigned.filter(
    (row) =>
      row.eventDateId !== null &&
      removedSet.has(row.eventDateId) &&
      ACTIVE_ASSIGNED_ITEM_STATUSES.has(row.status),
  );
  if (conflicts.length === 0) return;

  const itemIds = [...new Set(conflicts.map((row) => row.itemId))];
  const items = await repos.items.findByIds({ ids: itemIds });
  const itemNameById = new Map(items.map((item) => [item.id, item.name]));
  throw new ApiError(
    "ATTENDEE_DATE_HAS_ASSIGNED_ITEMS",
    "Remove the assigned items for these dates before removing the dates",
    {
      path: ["eventDateIds"],
      exposeDetails: true,
      details: {
        conflicts: conflicts.map((row) => ({
          eventDateId: row.eventDateId,
          assignedItemId: row.id,
          itemId: row.itemId,
          itemName: itemNameById.get(row.itemId) ?? null,
        })),
      },
    },
  );
}
