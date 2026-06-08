import type { Attendee, Repositories } from "@runsheet/database";
import {
  type AttendeeCustomFieldValueEntry,
  formatAttendeeDisplayId,
} from "@runsheet/validation";
import { recordAttendeeMovedGuestlist } from "../activity";
import { assertAssignedItemsAvailableForGuestlist } from "./assign-eligibility";
import { resolveAttendeeCustomFieldValues } from "./custom-field-values";
import { requireTargetGuestlist } from "./guestlist";

export type GuestlistMoveResult = {
  attendee: Attendee;
  /** False when the target equals the current guestlist (no-op, no activity). */
  moved: boolean;
};

/**
 * Moves an attendee to a target guestlist inside the caller's transaction,
 * preserving `display_number` and ALL stored custom-field values. Values for
 * fields absent on the target are NOT deleted — they stay hidden via read-time
 * filtering (spec 0029 §State Transitions).
 *
 * The target must be a non-deleted, active guestlist in the same event/workspace.
 * The move is REJECTED (`INVALID_INPUT`) when the target's required active fields
 * would be unsatisfied by the attendee's existing values — checked by replaying
 * those values through the target guestlist with unknown-field entries ignored.
 *
 * Returns `moved: false` (and records no activity) when the target equals the
 * current guestlist. Shared by `change-attendee-guestlist` and the guestlist
 * branch of `update-attendee`.
 */
export const applyGuestlistMove = async (args: {
  repos: Repositories;
  attendee: Attendee;
  workspaceId: string;
  targetGuestlistId: string;
  actorUserId: string;
}): Promise<GuestlistMoveResult> => {
  const { repos, attendee, workspaceId, actorUserId } = args;

  if (args.targetGuestlistId === attendee.guestlistId) {
    return { attendee, moved: false };
  }

  const targetGuestlist = await requireTargetGuestlist(repos, {
    guestlistId: args.targetGuestlistId,
    eventId: attendee.eventId,
    workspaceId,
  });

  const fromGuestlist = await repos.guestlists.findById(attendee.guestlistId);

  // Replay the attendee's existing values against the target guestlist so the
  // required-field gate runs; values for fields not on the target are ignored
  // (preserved + hidden), never rejected.
  const existingValues =
    await repos.attendeeCustomFieldValues.listByAttendeeIds({
      attendeeIds: [attendee.id],
    });
  const replayValues: AttendeeCustomFieldValueEntry[] = existingValues.map(
    (row) => ({ customFieldId: row.customFieldId, value: row.value }),
  );
  await resolveAttendeeCustomFieldValues({
    repos,
    guestlistId: targetGuestlist.id,
    inputValues: replayValues,
    onUnknownField: "ignore",
  });
  await assertAssignedItemsAvailableForGuestlist({
    repos,
    attendeeId: attendee.id,
    targetGuestlistId: targetGuestlist.id,
    path: ["guestlistId"],
  });

  const updated = await repos.attendees.update(attendee.id, {
    guestlistId: targetGuestlist.id,
    updatedByUserId: actorUserId,
  });

  await recordAttendeeMovedGuestlist(repos, {
    workspaceId,
    eventId: attendee.eventId,
    actorUserId,
    attendeeId: attendee.id,
    fromGuestlistId: attendee.guestlistId,
    toGuestlistId: targetGuestlist.id,
    fromDisplayId: formatAttendeeDisplayId(
      fromGuestlist?.codePrefix ?? "",
      attendee.displayNumber,
    ),
    toDisplayId: formatAttendeeDisplayId(
      targetGuestlist.codePrefix,
      updated.displayNumber,
    ),
  });

  return { attendee: updated, moved: true };
};
