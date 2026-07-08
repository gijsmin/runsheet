import type { AssignedItemStatus } from "@runsheet/database";

/**
 * The strict assigned-item lifecycle (spec 0032 CQ-1 / WP-10, extended with
 * reactivation). A transition is legal only if `to` is listed for the current
 * `from` status:
 *
 *   pending  -> approved | declined
 *   approved -> revoked
 *   revoked  -> pending | approved
 *   declined -> approved
 *
 * `declined -> approved` and `revoked -> approved` are REACTIVATION: raising an
 * approved quantity restores previously declined/revoked unit rows (oldest
 * first) before new rows are created, so the row identity — and any future
 * per-unit credential attached to it (e.g. a ticket barcode) — survives a
 * decline/revoke + re-grant cycle. Declined and revoked rows are never issued
 * (decline/revoke of an issued copy is blocked), so reactivating to `approved`
 * cannot resurrect issued state.
 *
 * A same-status request is NOT a transition (it returns false here); callers
 * short-circuit those as idempotent no-ops before consulting this table, so a
 * re-issued batch neither writes a status update nor a duplicate activity row.
 *
 * Over-approval / allocation enforcement is intentionally NOT modeled here: no
 * allocation, limit, quota, or capacity is consulted in the current
 * assigned-item code path (see `assign-eligibility.ts` — limits are deferred).
 * That guard lands with the held order/allocation layer (WP-24 / spec 0032).
 */
const ALLOWED_ASSIGNED_ITEM_TRANSITIONS: Readonly<
  Record<AssignedItemStatus, readonly AssignedItemStatus[]>
> = {
  pending: ["approved", "declined"],
  approved: ["revoked"],
  revoked: ["pending", "approved"],
  declined: ["approved"],
};

/** True when changing an assigned item from `from` to `to` is a legal transition. */
export const isAllowedAssignedItemTransition = (
  from: AssignedItemStatus,
  to: AssignedItemStatus,
): boolean => ALLOWED_ASSIGNED_ITEM_TRANSITIONS[from].includes(to);
