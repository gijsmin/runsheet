import { plural } from "./plural";

/**
 * What the operator is told about a local change that hasn't reached the server.
 *
 * The local SQLite transaction *is* the save — a delivery in progress on a
 * healthy connection is nobody's business, so it maps to `healthy` and renders
 * nothing at all. Only a blocked delivery (`offlinePending`), a rejected one
 * (`needsAttention`), or one needing a decision (`conflict`) is worth an icon.
 */
export type DeliveryState =
  | "healthy"
  | "offlinePending"
  | "needsAttention"
  | "conflict";

export type VisibleDeliveryState = Exclude<DeliveryState, "healthy">;

/** Short visible label plus the fuller sentence screen readers get. */
export const DELIVERY_COPY: Record<
  VisibleDeliveryState,
  { label: string; accessibilityLabel: string }
> = {
  offlinePending: {
    label: "Saved on this device",
    accessibilityLabel: "Saved on this device. Will update when connected.",
  },
  needsAttention: {
    label: "Needs attention",
    accessibilityLabel: "Couldn’t update online. Open attendee for details.",
  },
  conflict: {
    label: "Choose which version to keep",
    accessibilityLabel: "Changed in two places. Choose which version to keep.",
  },
};

/**
 * The Account screen's "Saved data" line. A pending change on a live connection
 * is a sub-second background delivery, so the healthy state is simply "Up to
 * date" — never a zero-count tally.
 */
export const savedDataSummary = (args: {
  pending: number;
  needsAttention: number;
  connected: boolean;
}): string => {
  const waiting = args.connected ? 0 : args.pending;
  const attention = args.needsAttention;

  if (waiting === 0 && attention === 0) return "Up to date";
  if (attention === 0) {
    return `${waiting} ${plural(waiting, "update", "updates")} will be sent when connected`;
  }
  if (waiting === 0) {
    return `${attention} ${plural(attention, "update needs", "updates need")} attention`;
  }
  return `${waiting} ${plural(waiting, "update", "updates")} waiting for connection · ${attention} ${plural(attention, "needs", "need")} attention`;
};

/** Short right-hand value for the Account "Saved data" row. */
export const savedDataShortStatus = (args: {
  pending: number;
  needsAttention: number;
  connected: boolean;
}): string => {
  if (args.needsAttention > 0) return "Needs attention";
  if (!args.connected && args.pending > 0) return `${args.pending} pending`;
  return "Up to date";
};

/** Set on a form's action bar before the write, so the outcome is no surprise. */
export const OFFLINE_SAVE_NOTE =
  "You’re offline — this saves on this device and updates online when you reconnect.";

/** Inline chip beside a value that is saved locally but not yet online. */
export const SAVED_ON_DEVICE_LABEL = "Saved on this device";
