import type { DeliveryState } from "@/copy/sync-copy";
import type {
  AttendeeListRowModel,
  AttendeeStatusValue,
} from "../attendee.types";

export type AttendeeLifecycleStage =
  | "DECLINED"
  | "PENDING"
  | "CHECKED_IN"
  | "ISSUED"
  | "APPROVED";

/**
 * Local lifecycle derivation mirroring the server's precedence
 * (DECLINED > PENDING > CHECKED_IN > ISSUED > APPROVED), gated on the
 * viewer's cached permissions the same way the server masks signals.
 */
export const deriveLifecycleStage = (args: {
  status: AttendeeStatusValue;
  hasActiveCheckIn: boolean;
  hasIssuedItem: boolean;
  permissions: readonly string[];
}): AttendeeLifecycleStage => {
  if (args.status === "DECLINED") return "DECLINED";
  if (args.status === "PENDING") return "PENDING";
  if (args.hasActiveCheckIn && args.permissions.includes("checkin.view")) {
    return "CHECKED_IN";
  }
  if (args.hasIssuedItem && args.permissions.includes("item.view")) {
    return "ISSUED";
  }
  return "APPROVED";
};

/**
 * What to surface about an attendee's unsent local changes.
 *
 * `pending` while connected means a delivery is in flight on a healthy
 * connection — the local write already succeeded, so there is nothing to tell
 * the operator and this resolves to `healthy`. The orange cloud appears only
 * once delivery is actually blocked.
 */
export const deliveryState = (args: {
  syncStatus: AttendeeListRowModel["syncStatus"];
  deletedRemotely: boolean;
  /** Device online *and* the API answering. */
  connected: boolean;
}): DeliveryState => {
  if (args.deletedRemotely || args.syncStatus === "conflict") return "conflict";
  if (args.syncStatus === "failed") return "needsAttention";
  if (args.syncStatus === "pending" && !args.connected) return "offlinePending";
  return "healthy";
};

/**
 * Secondary line under the attendee name: display id and guestlist. The display
 * id is issued by the server, so an attendee created on the device genuinely
 * has none yet — that is an identity gap, not a sync status.
 */
export const rowSubtitle = (row: {
  displayId: string | null;
  guestlistName: string | null;
}): string => {
  const parts = [row.displayId ?? "New", row.guestlistName].filter(
    (part): part is string => part !== null && part.length > 0,
  );
  return parts.join(" · ");
};

/**
 * Full metadata line for a list row. Approved attendees read
 * `DISPLAY-ID · Guestlist`; non-approved ones replace the guestlist with the
 * state (`GST-47 · Pending approval`) — on the floor, the state is what the
 * operator needs before the affiliation. Kept pure so the row stays thin.
 */
export const rowMeta = (row: {
  displayId: string | null;
  guestlistName: string | null;
  status: AttendeeStatusValue;
}): { text: string; tone: "neutral" | "pendingApproval" | "declined" } => {
  const id = row.displayId ?? "New";
  if (row.status === "PENDING") {
    return { text: `${id} · Pending approval`, tone: "pendingApproval" };
  }
  if (row.status === "DECLINED") {
    return { text: `${id} · Declined`, tone: "declined" };
  }
  return { text: rowSubtitle(row), tone: "neutral" };
};

/**
 * The row's trailing check-in cell for the selected event date: the check-in
 * time, a warning mark for
 * declined ones, or nothing (pending / not attending — the meta line already
 * carries the state).
 */
export type RowRightModel =
  | { kind: "checkedIn"; time: string; pendingSync: boolean }
  | { kind: "declined" }
  | { kind: "none" };

export const rowRightModel = (
  row: Pick<
    AttendeeListRowModel,
    "checkedInAt" | "checkInPending" | "attendsSelectedDate" | "status"
  >,
  formatTime: (iso: string) => string,
): RowRightModel => {
  // An anyway-check-in stays visible even when the attendee isn't on this
  // date's list or was later declined.
  if (row.checkedInAt !== null) {
    return {
      kind: "checkedIn",
      time: formatTime(row.checkedInAt),
      pendingSync: row.checkInPending,
    };
  }
  if (row.status === "DECLINED") return { kind: "declined" };
  return { kind: "none" };
};

/**
 * Which empty state the roster shows. Search wins over filters when both are
 * active — the search term is what the operator typed last and can see.
 */
export type OverviewEmptyModel =
  | { kind: "noEvent" }
  | { kind: "notDownloaded" }
  | { kind: "notAvailableOffline" }
  | { kind: "search"; term: string }
  | { kind: "filters" }
  | { kind: "noAttendees" };

export const overviewEmptyModel = (args: {
  hasEvent: boolean;
  downloaded: boolean;
  deviceOnline: boolean;
  searchTerm: string;
  filterCount: number;
}): OverviewEmptyModel => {
  if (!args.hasEvent) return { kind: "noEvent" };
  if (!args.downloaded) {
    return args.deviceOnline
      ? { kind: "notDownloaded" }
      : { kind: "notAvailableOffline" };
  }
  const term = args.searchTerm.trim();
  if (term.length > 0) return { kind: "search", term };
  if (args.filterCount > 0) return { kind: "filters" };
  return { kind: "noAttendees" };
};

/**
 * The count line's zero-result form: search reads a plain "No results";
 * filters and the empty event keep the bold-zero figure ("0 results",
 * "0 attendees") per the empty-state designs.
 */
export const attendeeZeroLine = (
  kind: "search" | "filters" | "noAttendees",
): { count: number | null; label: string } => {
  if (kind === "search") return { count: null, label: "No results" };
  if (kind === "filters") return { count: 0, label: "results" };
  return { count: 0, label: "attendees" };
};

/**
 * The line above the list. Unfiltered it reports the date's progress
 * ("142 checked in · 34 remaining"); with a filter or search active it
 * reports the result set instead ("34 results · 18 checked in").
 */
export const attendeeCountsLine = (args: {
  filtered: boolean;
  stats: { checkedIn: number; remaining: number };
  resultCount: number;
  resultCheckedIn: number;
}): {
  leadCount: number;
  leadLabel: string;
  tailCount: number;
  tailLabel: string;
} =>
  args.filtered
    ? {
        leadCount: args.resultCount,
        leadLabel: args.resultCount === 1 ? "result" : "results",
        tailCount: args.resultCheckedIn,
        tailLabel: "checked in",
      }
    : {
        leadCount: args.stats.checkedIn,
        leadLabel: "checked in",
        tailCount: args.stats.remaining,
        tailLabel: "remaining",
      };

/**
 * Scope of the pending-attendee decision, mirroring the dashboard's combined
 * decision honestly: one Approve button whose caption names exactly what it
 * covers. The item part rides only when the operator can approve items AND
 * pending units exist — the UI never promises items it will not approve.
 */
export type AttendeeDecisionModel = {
  includeItems: boolean;
  /** Caption under the decision buttons. */
  note: string;
  /** Body of the decline confirmation dialog. */
  declineMessage: string;
};

export const attendeeDecisionModel = (args: {
  canApproveItems: boolean;
  pendingItemCount: number;
}): AttendeeDecisionModel => {
  const count = args.pendingItemCount;
  const noun = count === 1 ? "allocation" : "allocations";
  if (count > 0 && args.canApproveItems) {
    return {
      includeItems: true,
      note: `Also approves ${count} pending ${noun}.`,
      declineMessage: `Also declines ${count} pending ${noun}. Approved and issued items stay untouched.`,
    };
  }
  if (count > 0) {
    return {
      includeItems: false,
      note: `Approves the attendee only · ${count} ${noun} ${count === 1 ? "stays" : "stay"} pending.`,
      declineMessage:
        "Declining keeps their items untouched. You can approve them again later.",
    };
  }
  return {
    includeItems: false,
    note: "This attendee is waiting for approval.",
    declineMessage:
      "Declining keeps their items untouched. You can approve them again later.",
  };
};

const ROLE_BLOCKED = "Check-in isn’t allowed for your role.";

export type CheckInPanelRow = {
  id: string;
  label: string;
  /** The date's startsAt ISO — the panel formats the calendar day from it. */
  day?: string;
  attends: boolean;
};

/**
 * What the check-in section renders. Rows are the attendee's dates PLUS any
 * date they were checked into anyway — an anyway-check-in must stay visible
 * (and undoable) even though the attendee isn't on that date's list. The
 * remainder is offerable through "Check in for another date…". A date-less
 * event (or an attendee on no dates) collapses to the single "Event" row,
 * whose check-in rides the null-date sentinel.
 */
export const checkInPanelModel = (args: {
  allDates: readonly { id: string; label: string; day?: string }[];
  attendedIds: ReadonlySet<string>;
  checkedInDateIds: ReadonlySet<string>;
}): {
  rows: readonly CheckInPanelRow[];
  otherDates: readonly { id: string; label: string }[];
} => {
  const rows = args.allDates
    .filter(
      (date) =>
        args.attendedIds.has(date.id) || args.checkedInDateIds.has(date.id),
    )
    .map((date) => ({ ...date, attends: args.attendedIds.has(date.id) }));
  const otherDates = args.allDates.filter(
    (date) =>
      !args.attendedIds.has(date.id) && !args.checkedInDateIds.has(date.id),
  );
  if (rows.length === 0) {
    return {
      rows: [{ id: "", label: "Event", attends: true }],
      otherDates,
    };
  }
  return { rows, otherDates };
};

/**
 * How the check-in section behaves for this attendee. Every date row owns its
 * own action (`actionable`); a pending attendee's rows read "Awaiting
 * approval"; otherwise the section is blocked with a plain-language reason —
 * never a faded button pretending to be an action.
 */
export type CheckInPanelState =
  | { kind: "actionable" }
  | { kind: "awaitingApproval" }
  | { kind: "blocked"; reason: string };

export const checkInPanelState = (args: {
  status: AttendeeStatusValue;
  canPerform: boolean;
  canUndo: boolean;
}): CheckInPanelState => {
  if (args.status === "PENDING") return { kind: "awaitingApproval" };
  if (args.status === "DECLINED") {
    return { kind: "blocked", reason: "This attendee was declined." };
  }
  if (!args.canPerform && !args.canUndo) {
    return { kind: "blocked", reason: ROLE_BLOCKED };
  }
  return { kind: "actionable" };
};
