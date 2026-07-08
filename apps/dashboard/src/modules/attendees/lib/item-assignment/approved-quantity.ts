/**
 * Pure planner for a cell-scoped "approved quantity" change. The assigned-items
 * popover stepper sets a target number of APPROVED copies for one item × date
 * cell; this turns that target into the minimal existing-mutation operation:
 *
 * - increase → REACTIVATE the oldest declined/revoked copies first (approve
 *   them by id — the same row, and any future per-unit credential on it, comes
 *   back), then assign any remaining delta as new copies with
 *   `approvalIntent: APPROVED`
 * - decrease → revoke the oldest `-delta` *unissued* approved copies (by id)
 *
 * Only the approved allocation is touched — pending/requested counts are left
 * alone. Issued copies are locked (0035): they count toward the current total
 * but are never revoked, so the target is clamped to never drop below the issued
 * count and revocations come only from `revocableIds`. No React / GraphQL.
 */

export type ApprovedQuantityPlan =
  | { kind: "noop" }
  | { kind: "increase"; reactivateIds: string[]; assignQuantity: number }
  | { kind: "revoke"; ids: string[] };

/**
 * Pure planner for the popover's review decision on one cell's pending copies:
 * approve the first `approveCount` pending ids (creation order) and decline
 * the remainder, resolving the whole request. `approveCount` is clamped to
 * `[0, pendingIds.length]`.
 */
export const planPendingReviewSplit = (
  pendingIds: readonly string[],
  approveCount: number,
): { approveIds: string[]; declineIds: string[] } => {
  const safe = Math.min(
    pendingIds.length,
    Math.max(0, Math.trunc(approveCount)),
  );
  return {
    approveIds: pendingIds.slice(0, safe),
    declineIds: pendingIds.slice(safe),
  };
};

export const planApprovedQuantityChange = (
  /** All approved copy ids (incl. issued) — defines the current count. */
  approvedIds: readonly string[],
  target: number,
  /** Approved copies that may be revoked (unissued); defaults to all approved. */
  revocableIds: readonly string[] = approvedIds,
  /** Declined/revoked copies (creation order) — reactivated before new assigns. */
  reactivatableIds: readonly string[] = [],
): ApprovedQuantityPlan => {
  const current = approvedIds.length;
  const issuedCount = current - revocableIds.length;
  // Issued copies can't be revoked, so the approved count can't drop below them.
  const safeTarget = Math.max(issuedCount, Math.max(0, Math.trunc(target)));
  const delta = safeTarget - current;
  if (delta === 0) return { kind: "noop" };
  if (delta > 0) {
    const reactivateIds = reactivatableIds.slice(0, delta);
    return {
      kind: "increase",
      reactivateIds,
      assignQuantity: delta - reactivateIds.length,
    };
  }
  // Revoke the oldest revocable (unissued) copies first (creation order).
  return { kind: "revoke", ids: revocableIds.slice(0, -delta) };
};
