import type { CreateEventItemRow } from "../types";

const toggleId = (ids: readonly string[], id: string): string[] =>
  ids.includes(id) ? ids.filter((existing) => existing !== id) : [...ids, id];

/**
 * Toggle a date in an item row's applies-to selection. An empty selection means
 * the item is not date-specific; any selection switches it to specific-dates.
 */
export const toggleDateTargeting = (
  dateRowIds: readonly string[],
  id: string,
): Pick<CreateEventItemRow, "dateRowIds" | "appliesToMode"> => {
  const nextIds = toggleId(dateRowIds, id);
  return {
    dateRowIds: nextIds,
    appliesToMode: nextIds.length > 0 ? "SPECIFIC_DATES" : "NOT_DATE_SPECIFIC",
  };
};

/**
 * Toggle a guestlist in an item row's target subset. An empty selection means
 * the item applies to all guestlists.
 */
export const toggleGuestlistTargeting = (
  guestlistRowIds: readonly string[],
  id: string,
): Pick<CreateEventItemRow, "guestlistRowIds"> => ({
  guestlistRowIds: toggleId(guestlistRowIds, id),
});
