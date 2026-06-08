import type { AssignedItemStatus } from "@/modules/attendees/lib/assigned-items-types";
import type { AttendeeStatusGroup } from "@/modules/attendees/lib/status-groups";

/** Minimal assigned-item copy shape needed to plan an attendee approval. */
export type ApprovableCopy = {
  id: string;
  status: AssignedItemStatus;
};

export type AttendeeApprovalPlan = {
  /** Approve the attendee itself (only when it isn't already approved). */
  approveAttendee: boolean;
  /** Pending assigned-item copy ids to approve alongside (empty without permission). */
  pendingItemIds: string[];
  /**
   * Whether the "Approve" action is a no-op and should be disabled: only once the
   * attendee is approved AND no actionable pending items remain.
   */
  approveDisabled: boolean;
};

/** Ids of the copies still pending review — the ones an attendee approval clears. */
export const pendingAssignedItemIds = (
  copies: readonly ApprovableCopy[],
): string[] =>
  copies.filter((copy) => copy.status === "PENDING").map((copy) => copy.id);

/**
 * Plan the attendee "Approve" action. Approving an attendee also approves its
 * pending assigned items (when the viewer may approve items), so a single click
 * clears the whole review. The button is disabled only when the attendee is
 * approved AND there are no actionable pending items left — otherwise there is
 * still something to approve.
 */
export const planAttendeeApproval = (input: {
  status: AttendeeStatusGroup;
  copies: readonly ApprovableCopy[];
  canApproveItems: boolean;
}): AttendeeApprovalPlan => {
  const pendingItemIds = input.canApproveItems
    ? pendingAssignedItemIds(input.copies)
    : [];
  const attendeeApproved = input.status === "APPROVED";
  return {
    approveAttendee: !attendeeApproved,
    pendingItemIds,
    approveDisabled: attendeeApproved && pendingItemIds.length === 0,
  };
};
