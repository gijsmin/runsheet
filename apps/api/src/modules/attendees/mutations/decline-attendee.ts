import type { MutationResolvers } from "@generated/resolvers";
import {
  recordAssignedItemDeclined,
  recordAttendeeDeclined,
} from "../activity";
import { applyAttendeeDecision } from "../helpers/attendee-decision-items";

/**
 * Declines an attendee. With `includeItems` (requires `item.approve`), all the
 * attendee's pending assigned items are declined in the same transaction;
 * approved, issued, and revoked items are never touched. Full semantics
 * (permission split, idempotency, activity grouping) in
 * `applyAttendeeDecision`.
 */
export const declineAttendeeResolver: NonNullable<
  MutationResolvers["declineAttendee"]
> = (_parent, { attendeeId, includeItems, reviewNote }, ctx) =>
  applyAttendeeDecision(ctx, {
    attendeeId,
    includeItems,
    ...(reviewNote !== undefined ? { reviewNote } : {}),
    target: "declined",
    attendeePermissionKey: "attendee.decline",
    recordAttendee: recordAttendeeDeclined,
    recordItem: recordAssignedItemDeclined,
  });
