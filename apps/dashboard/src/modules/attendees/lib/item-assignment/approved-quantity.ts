/**
 * Pure planner for a cell-scoped "approved quantity" change. The assigned-items
 * popover stepper sets a target number of APPROVED copies for one item × date
 * cell; this turns that target into the minimal existing-mutation operation:
 *
 * - increase → assign `delta` new copies with `approvalIntent: APPROVED`
 * - decrease → revoke the oldest `-delta` *unissued* approved copies (by id)
 *
 * Only the approved allocation is touched — pending/requested counts are left
 * alone. Issued copies are locked (0035): they count toward the current total
 * but are never revoked, so the target is clamped to never drop below the issued
 * count and revocations come only from `revocableIds`. No React / GraphQL.
 */

export type ApprovedQuantityPlan =
  | { kind: "noop" }
  | { kind: "assign"; quantity: number }
  | { kind: "revoke"; ids: string[] };

export const planApprovedQuantityChange = (
  /** All approved copy ids (incl. issued) — defines the current count. */
  approvedIds: readonly string[],
  target: number,
  /** Approved copies that may be revoked (unissued); defaults to all approved. */
  revocableIds: readonly string[] = approvedIds,
): ApprovedQuantityPlan => {
  const current = approvedIds.length;
  const issuedCount = current - revocableIds.length;
  // Issued copies can't be revoked, so the approved count can't drop below them.
  const safeTarget = Math.max(issuedCount, Math.max(0, Math.trunc(target)));
  const delta = safeTarget - current;
  if (delta === 0) return { kind: "noop" };
  if (delta > 0) return { kind: "assign", quantity: delta };
  // Revoke the oldest revocable (unissued) copies first (creation order).
  return { kind: "revoke", ids: revocableIds.slice(0, -delta) };
};
