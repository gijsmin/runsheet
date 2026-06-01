import type { PartnerStatusTab } from "@/modules/partners/lib/parse-partner-route";
import type { PartnerListRow } from "@/modules/partners/lib/partner-row-model";

/** Active / Archived / All counts derived from a single bounded fetch. */
export type PartnerStatusCounts = {
  active: number;
  archived: number;
  all: number;
};

/**
 * Counts rows per status tab. The list is fetched once with
 * `includeArchived: true` (+ the active search/type), so every tab count is
 * derived client-side from the same row set (Task 01 decision).
 */
export const countPartnerStatuses = (
  rows: readonly PartnerListRow[],
): PartnerStatusCounts => {
  let active = 0;
  let archived = 0;
  for (const row of rows) {
    if (row.status === "ACTIVE") active += 1;
    else archived += 1;
  }
  return { active, archived, all: rows.length };
};

/** Filters the bounded row set to the selected status tab. */
export const filterPartnerRowsByTab = (
  rows: readonly PartnerListRow[],
  tab: PartnerStatusTab,
): PartnerListRow[] => {
  if (tab === "all") return [...rows];
  const status = tab === "active" ? "ACTIVE" : "ARCHIVED";
  return rows.filter((row) => row.status === status);
};

/** Sorts partner rows by name (case-insensitive), stable on id. */
export const sortPartnerRows = (
  rows: readonly PartnerListRow[],
): PartnerListRow[] =>
  [...rows].sort(
    (a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" }) ||
      a.id.localeCompare(b.id),
  );
