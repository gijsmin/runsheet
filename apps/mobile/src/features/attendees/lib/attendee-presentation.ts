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
 * Full metadata line for a list row: `DISPLAY-ID · Guestlist`, plus a
 * lifecycle suffix for non-approved attendees (approved shows nothing, keeping
 * the common case clean). Kept pure so the row stays a thin renderer.
 */
export const rowMeta = (row: {
  displayId: string | null;
  guestlistName: string | null;
  status: AttendeeStatusValue;
}): string => {
  const base = rowSubtitle(row);
  if (row.status === "PENDING") return `${base} · awaiting approval`;
  if (row.status === "DECLINED") return `${base} · declined`;
  return base;
};

/**
 * The single primary check-in action for the sticky bar. Multi-date attendees
 * target the next un-checked date; the per-date section owns the rest. A `none`
 * action carries a plain-language reason for its neutral disabled button.
 */
export type CheckInAction =
  | { kind: "none"; reason: string }
  | { kind: "checkIn"; dateId: string; label: string }
  | { kind: "undo"; dateId: string; label: string };

export const checkInActionBarModel = (args: {
  status: AttendeeStatusValue;
  canPerform: boolean;
  canUndo: boolean;
  /** Attended dates with display labels; `id === ""` is the no-date event. */
  dates: readonly { id: string; label: string }[];
  checkedInDateIds: ReadonlySet<string>;
}): CheckInAction => {
  if (args.status === "DECLINED") {
    return { kind: "none", reason: "This attendee was declined." };
  }
  if (args.status === "PENDING") {
    return {
      kind: "none",
      reason: "Only approved attendees can be checked in.",
    };
  }
  const dates =
    args.dates.length > 0 ? args.dates : [{ id: "", label: "Event" }];
  const multiDate = dates.length > 1;
  const next = dates.find((date) => !args.checkedInDateIds.has(date.id));
  if (next) {
    if (!args.canPerform) {
      return { kind: "none", reason: "Check-in isn’t allowed for your role." };
    }
    return {
      kind: "checkIn",
      dateId: next.id,
      label: multiDate ? `Check in · ${next.label}` : "Check in",
    };
  }
  if (!multiDate && args.canUndo) {
    return { kind: "undo", dateId: dates[0]?.id ?? "", label: "Undo check-in" };
  }
  return { kind: "none", reason: "Checked in." };
};

export type StatusFilterValue = "all" | AttendeeStatusValue | "checked-in";

export const STATUS_FILTERS: readonly {
  value: StatusFilterValue;
  label: string;
}[] = [
  { value: "all", label: "All" },
  { value: "APPROVED", label: "Approved" },
  { value: "PENDING", label: "Pending" },
  { value: "DECLINED", label: "Declined" },
  { value: "checked-in", label: "Checked in" },
];
