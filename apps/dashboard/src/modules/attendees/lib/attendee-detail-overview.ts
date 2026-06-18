/**
 * Overview-panel caps + selectors for the attendee detail page. The Overview
 * shows capped previews (latest remarks / latest history) and links to the full
 * Remarks / History tabs once the totals exceed the cap. Pure — unit-tested — so
 * the panels never inline the slice/threshold logic.
 */
import type {
  AttendeeHistoryRow,
  Remark,
} from "@/modules/attendees/components/attendee-detail-page/attendee-detail-view-model";

/** Overview shows at most this many latest remarks before linking to the Remarks tab. */
export const OVERVIEW_REMARKS_CAP = 5;
/** Overview shows at most this many latest history entries before the History tab. */
export const OVERVIEW_HISTORY_CAP = 5;

/** The newest {@link OVERVIEW_REMARKS_CAP} remarks (input is newest-first). */
export const latestRemarks = (remarks: readonly Remark[]): Remark[] =>
  remarks.slice(0, OVERVIEW_REMARKS_CAP);

/** The newest {@link OVERVIEW_HISTORY_CAP} history entries (input is newest-first). */
export const latestHistory = (
  history: readonly AttendeeHistoryRow[],
): AttendeeHistoryRow[] => history.slice(0, OVERVIEW_HISTORY_CAP);

/** Whether the Overview should link to the full Remarks tab (`total` = remark count). */
export const hasMoreRemarks = (total: number): boolean =>
  total > OVERVIEW_REMARKS_CAP;

/** Whether the Overview should link to the full History tab (`total` = activity count). */
export const hasMoreHistory = (total: number): boolean =>
  total > OVERVIEW_HISTORY_CAP;
