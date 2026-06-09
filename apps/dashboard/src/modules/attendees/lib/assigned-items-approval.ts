import type {
  AssignedItemCopy,
  AssignedItemGroupRow,
} from "@/modules/attendees/lib/assigned-items-types";

/** The four batch status transitions exposed on a grouped row's More menu. */
export type AssignedItemApprovalAction =
  | "approve"
  | "decline"
  | "revoke"
  | "restore";

/**
 * Whether a single copy is eligible for `action` based on its current status.
 * Mirrors the backend's per-id tolerance (the mutation accepts any subset and
 * applies the new status) while letting the UI send only the ids that actually
 * change — and hide an action entirely when nothing is eligible.
 * - approve  → pending/declined (not already approved, not revoked)
 * - decline  → pending/approved (not already declined, not revoked)
 * - revoke   → any non-revoked copy
 * - restore  → revoked copies only (returned to pending review)
 */
const isCopyEligibleForAction = (
  copy: AssignedItemCopy,
  action: AssignedItemApprovalAction,
): boolean => {
  const { status } = copy;
  switch (action) {
    case "approve":
      return status !== "APPROVED" && status !== "REVOKED";
    case "decline":
      return status !== "DECLINED" && status !== "REVOKED";
    case "revoke":
      return status !== "REVOKED" && !copy.issue;
    case "restore":
      return status === "REVOKED";
  }
};

/**
 * The assigned-item ids within a grouped row that `action` would change. Empty
 * when no copy is eligible — callers must treat an empty result as a no-op (no
 * mutation, no menu item).
 */
export const eligibleCopyIdsForAction = (
  copies: readonly AssignedItemCopy[],
  action: AssignedItemApprovalAction,
): string[] =>
  copies
    .filter((copy) => isCopyEligibleForAction(copy, action))
    .map((copy) => copy.id);

/**
 * Orders Overview preview rows "needs attention first": a row sorts by its most
 * urgent present status (pending → approved → declined → revoked). Revoked-only
 * rows are excluded upstream, so they never surface here. Stable sort preserves
 * the incoming (newest-first) order within a rank.
 */
const overviewRowRank = (row: AssignedItemGroupRow): number => {
  const { byStatus } = row.statusSummary;
  if (byStatus.PENDING > 0) return 0;
  if (byStatus.APPROVED > 0) return 1;
  if (byStatus.DECLINED > 0) return 2;
  return 3;
};

export const sortOverviewPreviewRows = (
  rows: readonly AssignedItemGroupRow[],
): AssignedItemGroupRow[] =>
  [...rows].sort((a, b) => overviewRowRank(a) - overviewRowRank(b));
