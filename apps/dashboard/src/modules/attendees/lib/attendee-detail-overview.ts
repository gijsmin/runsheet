/**
 * Overview-panel caps + selectors for the attendee detail page. The Overview
 * shows capped previews (latest notes / latest history) and links to the full
 * Notes / History tabs once the totals exceed the cap. Pure — unit-tested — so
 * the panels never inline the slice/threshold logic.
 */
import type {
  AttendeeHistoryRow,
  Note,
} from "@/modules/attendees/components/attendee-detail-page/attendee-detail-view-model";

/** Overview shows at most this many latest notes before linking to the Notes tab. */
export const OVERVIEW_NOTES_CAP = 5;
/** Overview shows at most this many latest history entries before the History tab. */
export const OVERVIEW_HISTORY_CAP = 5;
/** Overview shows at most this many grouped item rows before the Items tab. */
export const OVERVIEW_ITEM_GROUP_CAP = 6;

/** The newest {@link OVERVIEW_NOTES_CAP} notes (input is newest-first). */
export const latestNotes = (notes: readonly Note[]): Note[] =>
  notes.slice(0, OVERVIEW_NOTES_CAP);

/** The newest {@link OVERVIEW_HISTORY_CAP} history entries (input is newest-first). */
export const latestHistory = (
  history: readonly AttendeeHistoryRow[],
): AttendeeHistoryRow[] => history.slice(0, OVERVIEW_HISTORY_CAP);

/** Whether the Overview should link to the full Notes tab (`total` = note count). */
export const hasMoreNotes = (total: number): boolean =>
  total > OVERVIEW_NOTES_CAP;

/** Whether the Overview should link to the full History tab (`total` = activity count). */
export const hasMoreHistory = (total: number): boolean =>
  total > OVERVIEW_HISTORY_CAP;
