/**
 * Shared view-model types for the check-in surface. Pure data only — formatting
 * (i18n, time) happens in components so these stay unit-testable.
 */

export type CheckInAttendeeStatus = "PENDING" | "APPROVED" | "DECLINED";

/** Per-attendee item issue progress for the active date (server-derived). */
export type CheckInItemCounts = {
  assigned: number;
  issued: number;
  issuable: number;
};

/** A row in the left-pane queue, derived from a roster edge for the active date. */
export type CheckInRowView = {
  id: string;
  displayId: string;
  name: string;
  guestlistName: string;
  /** Guestlist accent color (hex/CSS) for the row dot; null falls back to brand. */
  guestlistColor: string | null;
  status: CheckInAttendeeStatus;
  checkedIn: boolean;
  /** Raw ISO timestamp of the active check-in, or null. */
  checkedInAt: string | null;
  /** True for single-date events; otherwise whether they attend the active date. */
  attendingActiveDate: boolean;
  /** Dimmed in the list: declined, or (multi-date) not attending the active date. */
  muted: boolean;
  items: CheckInItemCounts;
  remarkCount: number;
};

/** A blocker prevents a normal check-in (declined / pending-approval). */
export type CheckInBlocker =
  | { kind: "declined" }
  | { kind: "pending"; canApprove: boolean };

/** A warning flags something but does not prevent check-in. */
export type CheckInWarning =
  | { kind: "off-date" }
  | { kind: "required-items"; count: number };

/**
 * The primary action the sticky bar offers. `disabled` carries the reason so the
 * bar can render an explanatory, non-actionable state (pending without approval
 * permission, or a revoked attendee).
 */
export type CheckInAction =
  | { kind: "checked-in"; at: string }
  | { kind: "check-in" }
  | { kind: "check-in-anyway" }
  | { kind: "approve-and-check-in" }
  | { kind: "disabled"; reason: "needs-approval" | "declined" };

export type CheckInDetailState = {
  checkedIn: boolean;
  checkedInAt: string | null;
  attendingActiveDate: boolean;
  blocker: CheckInBlocker | null;
  warnings: CheckInWarning[];
  action: CheckInAction;
  /** Whether item issuing is permitted in the UI (approved attendee + permission). */
  canIssueItems: boolean;
};
