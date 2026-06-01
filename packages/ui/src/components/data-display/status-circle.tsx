import { cn } from "../../lib/utils";

/** Lifecycle states an attendee passes through (docs/designs/design-system.md §2). */
export type AttendeeStatus =
  | "invited"
  | "submitted"
  | "pending"
  | "approved"
  | "issued"
  | "checked-in"
  | "declined";

export type StatusCircleProps = {
  status: AttendeeStatus;
  size?: number;
  className?: string;
  title?: string;
};

/**
 * 14×14 SVG status indicator for the attendee lifecycle (v2.5 §7).
 *
 * Uses fill-the-glass progression (empty → 25% → 75% → full) clockwise
 * from 12 o'clock. Color encodes state family:
 *   gray  — invited, submitted, declined
 *   yellow — pending
 *   green — approved, issued
 *   indigo — checked-in
 *
 * Don't switch to icon-based differentiation for issued vs. checked-in
 * (v2.5 explicit call: color carries the difference, peripheral scan).
 */
export function StatusCircle({
  status,
  size = 14,
  className,
  title,
}: StatusCircleProps) {
  const label = title ?? STATUS_LABELS[status];
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox="0 0 14 14"
      width={size}
      height={size}
      className={cn("inline-block shrink-0", className)}
      data-status={status}
    >
      <title>{label}</title>
      {renderStatus(status)}
    </svg>
  );
}

const STATUS_LABELS: Record<AttendeeStatus, string> = {
  invited: "Invited",
  submitted: "Submitted",
  pending: "Pending",
  approved: "Approved",
  issued: "Issued",
  "checked-in": "Checked in",
  declined: "Declined",
};

/** Pie-slice paths centered at (7,7) with radius 6, starting at 12 o'clock. */
const SLICE_25 = "M 7 1 A 6 6 0 0 1 13 7 L 7 7 Z";
const SLICE_75 = "M 7 1 A 6 6 0 1 1 1 7 L 7 7 Z";
const CHECK_PATH = "M 4.2 7.2 L 6.2 9.2 L 9.8 5.4";
const X_PATH_1 = "M 4.6 4.6 L 9.4 9.4";
const X_PATH_2 = "M 9.4 4.6 L 4.6 9.4";

function renderStatus(status: AttendeeStatus) {
  switch (status) {
    case "invited":
      // dashed gray outline — awaiting first touch from the attendee
      return (
        <circle
          cx="7"
          cy="7"
          r="6"
          fill="none"
          stroke="var(--s-gray)"
          strokeWidth="1.4"
          strokeDasharray="2 1.6"
        />
      );
    case "submitted":
      return (
        <circle
          cx="7"
          cy="7"
          r="6"
          fill="none"
          stroke="var(--s-gray)"
          strokeWidth="1.4"
        />
      );
    case "pending":
      return (
        <>
          <circle
            cx="7"
            cy="7"
            r="6"
            fill="none"
            stroke="var(--s-yellow)"
            strokeWidth="1.4"
          />
          <path d={SLICE_25} fill="var(--s-yellow)" />
        </>
      );
    case "approved":
      return (
        <>
          <circle
            cx="7"
            cy="7"
            r="6"
            fill="none"
            stroke="var(--s-green)"
            strokeWidth="1.4"
          />
          <path d={SLICE_75} fill="var(--s-green)" />
        </>
      );
    case "issued":
      return (
        <>
          <circle cx="7" cy="7" r="6" fill="var(--s-green)" />
          <path
            d={CHECK_PATH}
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );
    case "checked-in":
      return (
        <>
          <circle cx="7" cy="7" r="6" fill="var(--brand)" />
          <path
            d={CHECK_PATH}
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );
    case "declined":
      return (
        <>
          <circle cx="7" cy="7" r="6" fill="var(--s-gray)" />
          <path
            d={X_PATH_1}
            stroke="#ffffff"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d={X_PATH_2}
            stroke="#ffffff"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </>
      );
  }
}
