import type { MutationResolvers } from "@generated/resolvers";
import {
  recordAssignedItemApproved,
  recordAttendeeApproved,
} from "../activity";
import { applyAttendeeDecision } from "../helpers/attendee-decision-items";

/**
 * Approves an attendee. With `includeItems` (requires `item.approve`), all the
 * attendee's pending assigned items are approved in the same transaction — one
 * organiser decision resolves the whole request. Full semantics (permission
 * split, idempotency, activity grouping) in `applyAttendeeDecision`.
 */
export const approveAttendeeResolver: NonNullable<
  MutationResolvers["approveAttendee"]
> = (_parent, { attendeeId, includeItems, clientOperationId }, ctx) =>
  applyAttendeeDecision(ctx, {
    attendeeId,
    includeItems,
    clientOperationId,
    target: "approved",
    attendeePermissionKey: "attendee.approve",
    recordAttendee: recordAttendeeApproved,
    recordItem: recordAssignedItemApproved,
  });
