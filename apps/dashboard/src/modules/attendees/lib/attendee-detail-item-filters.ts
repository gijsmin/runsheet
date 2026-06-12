/**
 * Pure filtering for the attendee detail **Items tab** (the Overview is always
 * unfiltered). Operates on the grouped `AssignedItemGroup` model: the event-date
 * filter narrows a parent row to only its matching allocations (and recomputes
 * the row's counts + status); search/status/category are group-level predicates.
 * No React — unit-tested directly.
 */
import {
  type AssignedItemGroup,
  getAttendeeDetailItemStatus,
} from "./attendee-detail-items";

export type AttendeeItemStatusFilter = "all" | "pending" | "approved";

export type AttendeeItemFilter = {
  /** Free-text match against the item name (case-insensitive). */
  search: string;
  status: AttendeeItemStatusFilter;
  /** Item category, or null for "all categories". */
  categoryId: string | null;
  /** Event date id, or null for "all dates" — narrows allocations when set. */
  eventDateId: string | null;
};

export type AttendeeItemFilterOptions = {
  categories: string[];
  eventDates: { id: string; label: string }[];
};

/** The inactive filter — the Items panel's initial state and the "Clear" target. */
export const EMPTY_ATTENDEE_ITEM_FILTER: AttendeeItemFilter = {
  search: "",
  status: "all",
  categoryId: null,
  eventDateId: null,
};

/**
 * Distinct item-type count above which the Items-tab filter bar is worth showing.
 * At or below this, the list is short enough to scan, so the search + three
 * selects are noise. The design review suggested ~8; we show from 7 types up,
 * which is where a festival attendee's item set (parking, drinks, meals,
 * wristband, shirt, pass…) starts to benefit from search/status/date filtering.
 */
export const ITEMS_FILTER_TYPE_THRESHOLD = 6;

/** True when any filter dimension narrows the list (whitespace-only search ignored). */
export const hasActiveItemFilters = (filter: AttendeeItemFilter): boolean =>
  filter.search.trim().length > 0 ||
  filter.status !== "all" ||
  filter.categoryId !== null ||
  filter.eventDateId !== null;

/** Distinct category + event-date options derived from the unfiltered groups. */
export const getAssignedItemFilterOptions = (
  groups: readonly AssignedItemGroup[],
): AttendeeItemFilterOptions => {
  const categories = new Set<string>();
  const eventDates = new Map<string, string>();
  for (const group of groups) {
    if (group.category) categories.add(group.category);
    for (const allocation of group.allocations) {
      if (allocation.eventDateId !== null) {
        eventDates.set(
          allocation.eventDateId,
          allocation.eventDateLabel ?? allocation.eventDateId,
        );
      }
    }
  }
  return {
    categories: [...categories].sort((a, b) => a.localeCompare(b)),
    eventDates: [...eventDates].map(([id, label]) => ({ id, label })),
  };
};

/** Rebuild a group from a subset of its allocations, recomputing counts + status. */
const recountGroup = (
  group: AssignedItemGroup,
  allocations: AssignedItemGroup["allocations"],
): AssignedItemGroup => {
  const approvedCount = allocations.reduce(
    (sum, a) => sum + a.approvedCount,
    0,
  );
  const pendingCount = allocations.reduce((sum, a) => sum + a.pendingCount, 0);
  return {
    ...group,
    allocations,
    approvedCount,
    pendingCount,
    totalCount: approvedCount + pendingCount,
    status: getAttendeeDetailItemStatus({ approvedCount, pendingCount }),
  };
};

const matchesStatus = (
  group: AssignedItemGroup,
  status: AttendeeItemStatusFilter,
): boolean => {
  if (status === "pending") return group.pendingCount > 0;
  if (status === "approved") return group.approvedCount > 0;
  return true;
};

export const filterAssignedItemGroups = (
  groups: readonly AssignedItemGroup[],
  filter: AttendeeItemFilter,
): AssignedItemGroup[] => {
  const query = filter.search.trim().toLowerCase();
  const result: AssignedItemGroup[] = [];

  for (const group of groups) {
    // 1. Event date narrows allocations (and recomputes the row) before the
    //    count-based predicates run.
    let narrowed = group;
    if (filter.eventDateId !== null) {
      const allocations = group.allocations.filter(
        (a) => a.eventDateId === filter.eventDateId,
      );
      if (allocations.length === 0) continue;
      narrowed = recountGroup(group, allocations);
    }

    if (filter.categoryId !== null && narrowed.category !== filter.categoryId)
      continue;
    if (!matchesStatus(narrowed, filter.status)) continue;
    if (query.length > 0 && !narrowed.name.toLowerCase().includes(query))
      continue;

    result.push(narrowed);
  }

  return result;
};
