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
 * - Pending → blocked ("Approval required"); offer "Approve & check in" only with
 *   approval permission, else a disabled "Needs approval first". Issuing stays off
 *   until approval succeeds.
 * - Approved, off the active date (multi-date) → warn + a secondary "Check in
 *   anyway" (the backend accepts the active date for any same-event attendee).
 * - Approved with unissued items → a non-blocking "required items" warning.
 * Issuing is independent of check-in and allowed for any approved attendee.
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
    return {
      ...base(input),
      blocker,
      warnings,
      action,
      canIssueItems: false,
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
