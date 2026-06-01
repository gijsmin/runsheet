import type { EventListSearch } from "@/modules/events/lib/event-list-search";

/** Appends cursor-loaded Events rows without duplicating existing IDs. */
export const appendEventListRows = <TRow>(
  currentRows: readonly TRow[],
  nextRows: readonly TRow[],
  getRowId: (row: TRow) => string | number,
): TRow[] => {
  const seen = new Set(currentRows.map((row) => getRowId(row)));
  const uniqueNextRows = nextRows.filter((row) => {
    const id = getRowId(row);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });

  return [...currentRows, ...uniqueNextRows];
};

/** Builds a stable key for URL-controlled Events list state. */
export const createEventListRequestKey = (
  workspaceSlug: string,
  search: EventListSearch,
): string =>
  JSON.stringify({
    workspaceSlug,
    view: search.view,
    search: search.search ?? "",
    sort: search.sort,
    dir: search.dir,
  });
