import type {
  AssignedItemGroupRow,
  AssignedItemsFilter,
  AssignedItemsFilterKey,
} from "@/modules/attendees/lib/assigned-items-types";

/**
 * Filters grouped rows for the Items tab toolbar. Semantics:
 * - `all` excludes revoked rows (revoked surfaces only under an explicit
 *   revoked/archive view).
 * - `pending` / `approved` / `declined` match a row when **any** grouped copy
 *   has that status (a mixed-status row can match several chips).
 * - `downloadable` matches rows that have a downloadable summary.
 * - `revoked` matches rows containing any revoked copy (explicit view only).
 * - `search` matches the item name, description, or event-date label (case-
 *   insensitive).
 * - `eventDateIds` (when non-empty) keeps rows whose event date is selected;
 *   no-date rows match only when no date filter is active.
 */
export const filterAssignedItemRows = (
  rows: readonly AssignedItemGroupRow[],
  filter: AssignedItemsFilter,
): AssignedItemGroupRow[] => {
  const query = filter.search.trim().toLowerCase();
  const dateFilter = new Set(filter.eventDateIds);

  return rows.filter((row) => {
    if (!matchesStatus(row, filter.status)) return false;
    if (dateFilter.size > 0) {
      const dateId = row.eventDate?.id;
      if (!dateId || !dateFilter.has(dateId)) return false;
    }
    if (query.length > 0 && !matchesSearch(row, query)) return false;
    return true;
  });
};

const matchesStatus = (
  row: AssignedItemGroupRow,
  status: AssignedItemsFilterKey,
): boolean => {
  const { byStatus } = row.statusSummary;
  switch (status) {
    case "all":
      // Exclude rows that are entirely revoked from the default view.
      return row.statusSummary.total > byStatus.REVOKED;
    case "pending":
      return byStatus.PENDING > 0;
    case "approved":
      return byStatus.APPROVED > 0;
    case "declined":
      return byStatus.DECLINED > 0;
    case "downloadable":
      return row.downloadableSummary !== null;
    case "revoked":
      return byStatus.REVOKED > 0;
    default:
      return true;
  }
};

const matchesSearch = (row: AssignedItemGroupRow, query: string): boolean => {
  const haystacks = [
    row.item.name,
    row.item.description ?? "",
    row.item.category,
    row.eventDate?.name ?? "",
  ];
  return haystacks.some((value) => value.toLowerCase().includes(query));
};
