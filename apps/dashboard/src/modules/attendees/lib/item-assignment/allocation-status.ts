/**
 * Status primitives shared by the allocation matrix's cell underline, the cell
 * popover's status bar, and the breakdown rows. Pure (no React) — unit-tested
 * directly. The matrix builder depends on these types, not the other way around.
 */

/** The three active allocation statuses surfaced in the assigned-items matrix. */
export type AllocationTone = "approved" | "pending" | "requested";

/**
 * Per-cell active-status counts. `requested` is part of the model now but is 0
 * for live backend data (no source field yet); stories inject non-zero values.
 */
export type AllocationStatusBreakdown = {
  approved: number;
  pending: number;
  requested: number;
};

/**
 * Status → v2.5 color family (the utility suffix, e.g. `bg-status-green`).
 * approved = green, pending = amber/yellow, requested = blue (`status-blue`).
 */
export const STATUS_TONE: Record<AllocationTone, "green" | "yellow" | "blue"> =
  {
    approved: "green",
    pending: "yellow",
    requested: "blue",
  };

/** A single portion of the proportional status bar/underline. */
export type AllocationStatusSegment = { tone: AllocationTone; weight: number };

/** Total active units in a breakdown (approved + pending + requested). */
export const breakdownTotal = (breakdown: AllocationStatusBreakdown): number =>
  breakdown.approved + breakdown.pending + breakdown.requested;

/**
 * Ordered, non-zero status segments for a breakdown (approved → pending →
 * requested), each weighted by its count. Empty for a zero breakdown (the cell
 * renders no underline). Drives the proportional cell underline and the popover
 * status bar from the SAME data.
 */
export const toStatusSegments = (
  breakdown: AllocationStatusBreakdown,
): AllocationStatusSegment[] => {
  const segments: AllocationStatusSegment[] = [];
  if (breakdown.approved > 0)
    segments.push({ tone: "approved", weight: breakdown.approved });
  if (breakdown.pending > 0)
    segments.push({ tone: "pending", weight: breakdown.pending });
  if (breakdown.requested > 0)
    segments.push({ tone: "requested", weight: breakdown.requested });
  return segments;
};
