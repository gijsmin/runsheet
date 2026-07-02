import type {
  CheckInAction,
  CheckInAttendeeStatus,
  CheckInBlocker,
  CheckInDetailState,
  CheckInWarning,
} from "./types";

export type DeriveCheckInStateInput = {
  status: CheckInAttendeeStatus;
  checkedIn: boolean;
  checkedInAt: string | null;
  /** Single-date events: always true. Multi-date: attends the active date. */
  attendingActiveDate: boolean;
  single: boolean;
  /** Approved, not-yet-issued copies for the active date (drives the items warning). */
  issuableCount: number;
  permissions: { canApprove: boolean; canIssueItems: boolean };
};

/**
 * Derives the detail pane's blockers, warnings, primary action, and whether item
 * issuing is offered — faithful to the backend rules (0035):
 * - Declined → blocked; no check-in, no issuing.
 * - Pending → a non-blocking "Approval pending" warning; offer "Approve & check
 *   in" only with approval permission, else a disabled "Needs approval first".
 *   Item issuing is NOT gated on attendee approval — issuing follows each item's
 *   own status (the backend's `isIssuable` checks the assigned-item row, not the
 *   attendee), so approved items stay issuable while the attendee is pending.
 * - Approved, off the active date (multi-date) → warn + a secondary "Check in
 *   anyway" (the backend accepts the active date for any same-event attendee).
 * - Approved with unissued items → a non-blocking "required items" warning.
 * Issuing needs the issue permission; declined attendees never issue, and a
 * checked-in attendee must additionally be approved.
 */
export const deriveCheckInState = (
  input: DeriveCheckInStateInput,
): CheckInDetailState => {
  const { status, single, attendingActiveDate, issuableCount } = input;
  const approved = status === "APPROVED";
  const warnings: CheckInWarning[] = [];

  const itemsWarning = (): void => {
    if (issuableCount > 0) {
      warnings.push({ kind: "required-items", count: issuableCount });
    }
  };

  if (input.checkedIn) {
    itemsWarning();
    return {
      ...base(input),
      blocker: null,
      warnings,
      action: { kind: "checked-in", at: input.checkedInAt ?? "" },
      // After check-in, issuing additionally requires an approved attendee.
      canIssueItems: approved && input.permissions.canIssueItems,
    };
  }

  if (status === "DECLINED") {
    return {
      ...base(input),
      blocker: { kind: "declined" },
      warnings,
      action: { kind: "disabled", reason: "declined" },
      canIssueItems: false,
    };
  }

  if (status === "PENDING") {
    const canApprove = input.permissions.canApprove;
    const blocker: CheckInBlocker = { kind: "pending", canApprove };
    const action: CheckInAction = canApprove
      ? { kind: "approve-and-check-in" }
      : { kind: "disabled", reason: "needs-approval" };
    // Pending blocks check-in (approve first), but NOT item issuing: approved
    // items remain issuable — only item-level status (pending/revoked) locks a
    // row. The single "Approval pending" card already covers issuable items, so
    // skip the extra "required items" warning here to avoid stacked cards.
    return {
      ...base(input),
      blocker,
      warnings,
      action,
      canIssueItems: input.permissions.canIssueItems,
    };
  }

  // Approved, not yet checked in.
  const offActiveDate = !single && !attendingActiveDate;
  if (offActiveDate) warnings.push({ kind: "off-date" });
  itemsWarning();
  return {
    ...base(input),
    blocker: null,
    warnings,
    action: offActiveDate ? { kind: "check-in-anyway" } : { kind: "check-in" },
    canIssueItems: input.permissions.canIssueItems,
  };
};

const base = (
  input: DeriveCheckInStateInput,
): Pick<
  CheckInDetailState,
  "checkedIn" | "checkedInAt" | "attendingActiveDate"
> => ({
  checkedIn: input.checkedIn,
  checkedInAt: input.checkedInAt,
  attendingActiveDate: input.attendingActiveDate,
});
