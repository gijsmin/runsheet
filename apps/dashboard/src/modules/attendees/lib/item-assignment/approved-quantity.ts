/**
 * Pure planner for a cell-scoped "approved quantity" change. The assigned-items
 * popover stepper sets a target number of APPROVED copies for one item × date
 * cell; this turns that target into the minimal existing-mutation operation:
 *
 * - increase → assign `delta` new copies with `approvalIntent: APPROVED`
 * - decrease → revoke the oldest `-delta` approved copies (by id)
 *
 * Only the approved allocation is touched — pending/requested counts are left
 * alone. The target is clamped to a non-negative integer. No React / GraphQL.
 */

export type ApprovedQuantityPlan =
  | { kind: "noop" }
  | { kind: "assign"; quantity: number }
  | { kind: "revoke"; ids: string[] };

export const planApprovedQuantityChange = (
  approvedIds: readonly string[],
  target: number,
): ApprovedQuantityPlan => {
  const current = approvedIds.length;
  const safeTarget = Math.max(0, Math.trunc(target));
  const delta = safeTarget - current;
  if (delta === 0) return { kind: "noop" };
  if (delta > 0) return { kind: "assign", quantity: delta };
  // Revoke the oldest approved copies first (records arrive in creation order).
  return { kind: "revoke", ids: approvedIds.slice(0, -delta) };
};
