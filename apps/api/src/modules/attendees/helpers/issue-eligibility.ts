import type { AssignedItemStatus } from "@runsheet/database";

/** Issue eligibility (0035): an approved, not-yet-issued, non-deleted row. */
export const isIssuable = (row: {
  status: AssignedItemStatus;
  issuedAt: Date | null;
  deletedAt: Date | null;
}): boolean =>
  row.status === "approved" && row.issuedAt === null && row.deletedAt === null;

/** Undo-issue eligibility (0035): a currently-issued, non-deleted row. */
export const isIssueUndoable = (row: {
  issuedAt: Date | null;
  deletedAt: Date | null;
}): boolean => row.issuedAt !== null && row.deletedAt === null;

/**
 * Deterministic processing order for grouped issue / undo-issue: oldest
 * `created_at` first, tie-broken by `id`. Keeps the per-row activity stable.
 */
export const orderByCreatedAtThenId = <
  T extends { createdAt: Date; id: string },
>(
  rows: readonly T[],
): T[] =>
  [...rows].sort(
    (a, b) =>
      a.createdAt.getTime() - b.createdAt.getTime() ||
      (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );

/** Issuable rows in deterministic order (oldest first, tiebreak id). */
export const selectIssuableOrdered = <
  T extends {
    status: AssignedItemStatus;
    issuedAt: Date | null;
    deletedAt: Date | null;
    createdAt: Date;
    id: string;
  },
>(
  rows: readonly T[],
): T[] => orderByCreatedAtThenId(rows.filter(isIssuable));
