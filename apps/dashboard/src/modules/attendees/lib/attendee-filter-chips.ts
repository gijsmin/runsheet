import type {
  AttendeeListSearch,
  AttendeeStatusFilter,
} from "./attendee-list-search";
import type { AttendeeStatusGroup } from "./status-groups";

export type AttendeeFilterLabels = {
  search: string;
  status: string;
  statuses: Record<AttendeeStatusGroup, string>;
};

export type AttendeeFilterChip = {
  key: "search" | "status";
  label: string;
  value: string;
  nextSearch: AttendeeListSearch;
};

/**
 * Removable chips for the active search-param filters (search text + status).
 * The guestlist scope is a path segment (shown in the breadcrumb + sidebar), not
 * a search filter, so it is intentionally not a chip here.
 */
export const getAttendeeFilterChips = (
  search: AttendeeListSearch,
  labels: AttendeeFilterLabels,
): AttendeeFilterChip[] => {
  const chips: AttendeeFilterChip[] = [];
  const trimmedSearch = search.search.trim();

  if (trimmedSearch.length > 0) {
    chips.push({
      key: "search",
      label: labels.search,
      value: trimmedSearch,
      nextSearch: { ...search, search: "" },
    });
  }

  if (search.status !== "all") {
    chips.push({
      key: "status",
      label: labels.status,
      value: getStatusLabel(search.status, labels.statuses),
      nextSearch: { ...search, status: "all" },
    });
  }

  return chips;
};

const getStatusLabel = (
  status: Exclude<AttendeeStatusFilter, "all">,
  labels: Record<AttendeeStatusGroup, string>,
): string => labels[status];
