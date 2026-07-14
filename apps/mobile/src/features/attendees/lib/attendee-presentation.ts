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

export type AttendeeRowBadge = "pending" | "conflict" | "failed" | null;

/** Sync badge shown on a list row; null when fully synchronized. */
export const rowSyncBadge = (
  syncStatus: AttendeeListRowModel["syncStatus"],
  deletedRemotely: boolean,
): AttendeeRowBadge => {
  if (deletedRemotely || syncStatus === "conflict") return "conflict";
  if (syncStatus === "failed") return "failed";
  if (syncStatus === "pending") return "pending";
  return null;
};

/** Secondary line under the attendee name: display id and guestlist. */
export const rowSubtitle = (row: {
  displayId: string | null;
  guestlistName: string | null;
}): string => {
  const parts = [row.displayId ?? "Saving…", row.guestlistName].filter(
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
