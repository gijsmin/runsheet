import type {
  AssignedItemGroupRow,
  AssignedItemsFilter,
  AssignedItemsFilterKey,
  AssignedItemVariant,
} from "@/modules/attendees/lib/assigned-items-types";

/**
 * Filters item groups for the Items tab toolbar. The return value is still a
 * group list: matching nested variants are annotated in `matchedVariantKeys`
 * so the expanded UI can prioritize/highlight them without hiding operational
 * state inside a mixed context.
 */
export const filterAssignedItemGroups = (
  rows: readonly AssignedItemGroupRow[],
  filter: AssignedItemsFilter,
): AssignedItemGroupRow[] => {
  const query = filter.search.trim().toLowerCase();
  const dateFilter = new Set(filter.eventDateIds);
  const hasActiveFilter =
    query.length > 0 || filter.status !== "all" || dateFilter.size > 0;

  const visible: AssignedItemGroupRow[] = [];
  for (const row of rows) {
    const matchedVariantKeys = matchedVariants(row, {
      query,
      dateFilter,
      status: filter.status,
    });
    if (matchedVariantKeys.length === 0) continue;
    if (!hasActiveFilter) {
      visible.push(row);
      continue;
    }
    visible.push({ ...row, matchedVariantKeys });
  }
  return visible;
};

/** Backward-compatible alias while components migrate to item-first naming. */
export const filterAssignedItemRows = filterAssignedItemGroups;

type MatchInput = {
  query: string;
  dateFilter: Set<string>;
  status: AssignedItemsFilterKey;
};

const matchedVariants = (
  row: AssignedItemGroupRow,
  input: MatchInput,
): string[] => {
  if (input.status === "all" && isFullyRevoked(row)) return [];
  if (input.status === "mixed" && row.status !== "MIXED") return [];
  if (input.status === "downloadable" && row.downloadableSummary === null) {
    return [];
  }
  const groupSearchMatch =
    input.query.length > 0 && matchesGroupSearch(row, input.query);
  const allKeys = row.variants.map((variant) => variant.key);
  if (
    input.query.length === 0 &&
    input.dateFilter.size === 0 &&
    (input.status === "all" ||
      input.status === "mixed" ||
      input.status === "downloadable")
  ) {
    return allKeys;
  }
  return row.variants
    .filter((variant) => matchesVariant(row, variant, input, groupSearchMatch))
    .map((variant) => variant.key);
};

const matchesVariant = (
  row: AssignedItemGroupRow,
  variant: AssignedItemVariant,
  input: MatchInput,
  groupSearchMatch: boolean,
): boolean => {
  if (!matchesVariantStatus(row, variant, input.status)) return false;
  if (input.dateFilter.size > 0) {
    if (!variant.contextId || !input.dateFilter.has(variant.contextId)) {
      return false;
    }
  }
  if (input.query.length === 0) return true;
  return groupSearchMatch || matchesVariantSearch(variant, input.query);
};

const matchesVariantStatus = (
  row: AssignedItemGroupRow,
  variant: AssignedItemVariant,
  status: AssignedItemsFilterKey,
): boolean => {
  switch (status) {
    case "all":
      return !isFullyRevoked(row);
    case "pending":
      return variant.status === "PENDING";
    case "approved":
      return variant.status === "APPROVED";
    case "declined":
      return variant.status === "DECLINED";
    case "issued":
      return variant.issued > 0;
    case "mixed":
      return row.status === "MIXED";
    case "downloadable":
      return row.downloadableSummary !== null;
    case "revoked":
      return variant.status === "REVOKED";
    default:
      return true;
  }
};

const isFullyRevoked = (row: AssignedItemGroupRow): boolean =>
  row.statusSummary.total === row.statusSummary.byStatus.REVOKED;

const matchesGroupSearch = (
  row: AssignedItemGroupRow,
  query: string,
): boolean => {
  const haystacks = [
    row.item.name,
    row.item.description ?? "",
    row.item.category,
  ];
  return haystacks.some((value) => value.toLowerCase().includes(query));
};

const matchesVariantSearch = (
  variant: AssignedItemVariant,
  query: string,
): boolean => {
  const haystacks = [
    variant.contextLabel,
    statusSearchLabel(variant.status),
    variant.assignedByName ?? "",
  ];
  return haystacks.some((value) => value.toLowerCase().includes(query));
};

const statusSearchLabel = (status: AssignedItemVariant["status"]): string => {
  switch (status) {
    case "PENDING":
      return "pending review";
    case "APPROVED":
      return "approved";
    case "DECLINED":
      return "declined";
    case "REVOKED":
      return "revoked";
  }
};
