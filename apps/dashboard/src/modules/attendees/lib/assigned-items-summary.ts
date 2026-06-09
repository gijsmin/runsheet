import type {
  AssignedItemGroupRow,
  AssignedItemsFilter,
  AssignedItemsSummary,
} from "@/modules/attendees/lib/assigned-items-types";

/**
 * Counts behind the Items-tab summary line:
 * "4 accreditation types · 15 assigned" or
 * "Showing 3 of 4 accreditation types · 8 of 15 assigned".
 */
export const getAssignedItemsSummary = (
  allGroups: readonly AssignedItemGroupRow[],
  visibleGroups: readonly AssignedItemGroupRow[],
  filter: AssignedItemsFilter,
): AssignedItemsSummary => {
  const filtered = isFilterActive(filter);
  const totalAssigned = sumAssigned(allGroups, false);
  const visibleAssigned = sumAssigned(visibleGroups, filtered);
  return {
    totalTypes: allGroups.length,
    visibleTypes: visibleGroups.length,
    totalAssigned,
    visibleAssigned,
    pendingReview: sumPending(visibleGroups, filtered),
    filtered,
  };
};

/** Backward-compatible wrapper for surfaces that only need unfiltered counts. */
export const computeAssignedItemsSummary = (
  groups: readonly AssignedItemGroupRow[],
): AssignedItemsSummary =>
  getAssignedItemsSummary(groups, groups, {
    search: "",
    status: "all",
    eventDateIds: [],
  });

const isFilterActive = (filter: AssignedItemsFilter): boolean =>
  filter.search.trim().length > 0 ||
  filter.status !== "all" ||
  filter.eventDateIds.length > 0;

const sumAssigned = (
  groups: readonly AssignedItemGroupRow[],
  matchedOnly: boolean,
): number =>
  groups.reduce(
    (sum, group) => sum + sumVariants(group, matchedOnly, () => true),
    0,
  );

const sumPending = (
  groups: readonly AssignedItemGroupRow[],
  matchedOnly: boolean,
): number =>
  groups.reduce(
    (sum, group) =>
      sum +
      sumVariants(
        group,
        matchedOnly,
        (variant) => variant.status === "PENDING",
      ),
    0,
  );

const sumVariants = (
  group: AssignedItemGroupRow,
  matchedOnly: boolean,
  predicate: (variant: AssignedItemGroupRow["variants"][number]) => boolean,
): number => {
  const matched = new Set(group.matchedVariantKeys ?? []);
  return group.variants.reduce((sum, variant) => {
    if (matchedOnly && matched.size > 0 && !matched.has(variant.key)) {
      return sum;
    }
    return predicate(variant) ? sum + variant.quantity : sum;
  }, 0);
};
