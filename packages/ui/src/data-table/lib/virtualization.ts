import { DEFAULT_LOAD_MORE_THRESHOLD } from "./constants";

/**
 * Internal render model consumed by the virtualizer. A discriminated union so
 * grouped lists can interleave group headers (`type: "group"`) with their child
 * data rows (`type: "row"`); ungrouped lists only ever produce row items. The
 * virtualizer renders this model, never the raw `rows`. The grouped flatten
 * (with collapse semantics) lives in `grouping.ts`.
 */
export type DataTableFlatItem<TRow> =
  | {
      type: "row";
      /** The source row. */
      row: TRow;
      /** Stable key for this item — namespaced from the row id, never an index. */
      key: string;
      /** Owning group key when this row belongs to a group; else undefined. */
      groupKey?: string | undefined;
    }
  | {
      type: "group";
      /** The group key this header represents. */
      groupKey: string;
      /** Stable key for this item — namespaced from the group key, never an index. */
      key: string;
      /** Number of rows under this group (consumer-supplied count). */
      count: number;
      /** Whether the group is currently expanded. */
      isExpanded: boolean;
    };

/** Resolves the stable id for a row as a string virtual key. */
export const rowFlatItemKey = (id: string | number): string =>
  `row:${String(id)}`;

/** Resolves the stable id for a group header as a string virtual key. */
export const groupFlatItemKey = (groupKey: string): string =>
  `group:${groupKey}`;

/**
 * Flattens loaded rows into the ungrouped virtualized render model. The order
 * of `rows` is preserved 1:1 (the consumer owns ordering); each item carries a
 * stable `key` namespaced from the row id. Grouped flattening lives in
 * `grouping.ts` (`flattenGroupedRows`).
 */
export const flattenRows = <TRow>(
  rows: readonly TRow[],
  getRowId: (row: TRow) => string | number,
): DataTableFlatItem<TRow>[] =>
  rows.map((row) => ({
    type: "row",
    row,
    key: rowFlatItemKey(getRowId(row)),
  }));

/**
 * Derives the virtual item key for a flattened item. TanStack Virtual calls
 * this with the flattened index; we return the item's stable id-derived key so
 * measurement and DOM identity survive reorders and inserts. Never returns the
 * array index. Falls back to a deterministic string only when an index is out
 * of range (e.g. a stale measurement pass during a data swap).
 */
export const getFlatItemKey = <TRow>(
  items: readonly DataTableFlatItem<TRow>[],
  index: number,
): string => items[index]?.key ?? `__index-${index}`;

/**
 * True when the visible window reaches within `threshold` flattened items of
 * the end of the loaded range. Consumers use this to load the next page; the
 * DataTable never fetches. Returns false when there is nothing more to load or
 * the model is empty.
 */
export const isApproachingEnd = ({
  lastVisibleIndex,
  itemCount,
  hasMore,
  threshold = DEFAULT_LOAD_MORE_THRESHOLD,
}: {
  lastVisibleIndex: number;
  itemCount: number;
  hasMore: boolean;
  threshold?: number | undefined;
}): boolean => {
  if (!hasMore || itemCount === 0) return false;
  if (lastVisibleIndex < 0) return false;
  return lastVisibleIndex >= itemCount - 1 - Math.max(0, threshold);
};

/**
 * Stable identity string for the current result set. The virtualizer resets
 * its measurement cache and scroll position only when this changes, so loading
 * additional pages (which appends rows) must keep the identity stable while a
 * new filter/search/sort must change it. Consumers pass an explicit
 * `resultSetKey`; this helper normalizes an undefined key to an empty string so
 * a missing key never reads as "changed" on every render.
 */
export const resolveResultSetKey = (
  resultSetKey: string | number | undefined,
): string => (resultSetKey === undefined ? "" : String(resultSetKey));

/** True when the result-set identity changed between two renders. */
export const hasResultSetChanged = (
  previous: string | undefined,
  next: string,
): boolean => previous !== undefined && previous !== next;

/**
 * Decides whether the virtualized renderer must fall back to rendering every
 * loaded row instead of the windowed slice. The fallback exists for SSR / tests
 * / first paint where there is genuinely no scroll element to measure: with no
 * layout the virtualizer can never compute a range, so rendering all rows is the
 * only deterministic option. It is gated on the *absence of a resolved scroll
 * element*, never on a transiently-empty window — once an element is observed we
 * trust the virtualizer, otherwise a single empty measurement pass would
 * permanently defeat virtualization (the original bug). An empty model (no
 * rows) needs no fallback because there is nothing to render either way.
 */
export const shouldRenderAllRows = ({
  hasScrollElement,
  itemCount,
}: {
  hasScrollElement: boolean;
  itemCount: number;
}): boolean => itemCount > 0 && !hasScrollElement;

/**
 * Resolves the last flattened index currently in view for the load-more signal.
 * In the windowed path it is the last virtual item's index; in the render-all
 * fallback every loaded item is "visible", so it is the final index. Returns -1
 * for an empty model so `isApproachingEnd` short-circuits.
 */
export const resolveLastVisibleIndex = ({
  renderAll,
  itemCount,
  lastVirtualIndex,
}: {
  renderAll: boolean;
  itemCount: number;
  lastVirtualIndex: number | undefined;
}): number => {
  if (renderAll) return itemCount - 1;
  return lastVirtualIndex ?? -1;
};
