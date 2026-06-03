import type {
  AssignedItemGroupRow,
  AssignedItemsSummary,
} from "@/modules/attendees/lib/assigned-items-types";

/**
 * Counts behind the Items-tab summary line:
 * "Showing 6 assigned items · 9 total assigned · 1 pending review".
 *
 * Computed over the **visible (filtered)** rows so the line tracks the active
 * filter/search:
 * - `assignedItemCount` = number of visible grouped rows.
 * - `totalAssigned` = sum of visible rows' quantities (total copies).
 * - `pendingReview` = number of copies in pending review across visible rows.
 */
export const computeAssignedItemsSummary = (
  visibleRows: readonly AssignedItemGroupRow[],
): AssignedItemsSummary => {
  let totalAssigned = 0;
  let pendingReview = 0;
  for (const row of visibleRows) {
    totalAssigned += row.quantity;
    pendingReview += row.statusSummary.byStatus.PENDING;
  }
  return {
    assignedItemCount: visibleRows.length,
    totalAssigned,
    pendingReview,
  };
};
