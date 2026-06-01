import type * as React from "react";
import type { DataTableGrouping } from "./types";
import type { DataTableFlatItem } from "./virtualization";
import { groupFlatItemKey, rowFlatItemKey } from "./virtualization";

/**
 * Builds the accessible label for a collapsible group header. Uses the label
 * only when it is a plain string (rich nodes are not safe to stringify), and
 * appends the count when known so screen readers announce e.g. "Approved, 12".
 * Returns undefined when no string label is available, letting the toggle fall
 * back to its visible text content.
 */
export const buildGroupAccessibleLabel = (
  label: React.ReactNode,
  count: number | undefined,
): string | undefined => {
  if (typeof label !== "string") return undefined;
  return count === undefined ? label : `${label}, ${count}`;
};

/**
 * Buckets rows by their group key, preserving the incoming row order within
 * each bucket. The consumer owns ordering: group order is applied later by
 * `flattenGroupedRows`, and any user-selected sort is expected to already be
 * baked into `rows` (with the row id as the final tie-breaker on the consumer
 * side). Rows whose key is absent from `groupOrder` are still bucketed here so
 * an unexpected key is detectable; `flattenGroupedRows` decides what renders.
 */
export const bucketRowsByGroup = <TRow>(
  rows: readonly TRow[],
  getGroupKey: (row: TRow) => string,
): Map<string, TRow[]> => {
  const buckets = new Map<string, TRow[]>();
  for (const row of rows) {
    const key = getGroupKey(row);
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.push(row);
    } else {
      buckets.set(key, [row]);
    }
  }
  return buckets;
};

/**
 * Resolves the set of expanded group keys. Controlled `expanded` wins when
 * provided; otherwise falls back to the uncontrolled `defaultExpanded`, and
 * when neither is set every group in `groupOrder` is expanded by default. Only
 * keys present in `groupOrder` are kept so stale keys never leak in.
 */
export const resolveExpandedGroups = <TRow>(
  grouping: Pick<
    DataTableGrouping<TRow>,
    "groupOrder" | "defaultExpanded" | "expanded"
  >,
): Set<string> => {
  const order = new Set(grouping.groupOrder);
  if (grouping.expanded !== undefined) {
    return new Set(grouping.expanded.filter((key) => order.has(key)));
  }
  if (grouping.defaultExpanded !== undefined) {
    return new Set(grouping.defaultExpanded.filter((key) => order.has(key)));
  }
  return new Set(grouping.groupOrder);
};

/**
 * Computes the next expanded set when a single group key is toggled. Pure:
 * returns a new array, never mutates. Used by both the controlled
 * (`onExpandedChange`) and uncontrolled state paths.
 */
export const toggleExpandedGroup = (
  expanded: ReadonlySet<string>,
  groupKey: string,
): string[] => {
  const next = new Set(expanded);
  if (next.has(groupKey)) {
    next.delete(groupKey);
  } else {
    next.add(groupKey);
  }
  return [...next];
};

/**
 * Flattens grouped rows into the virtualized render model. Walks groups in the
 * consumer's `groupOrder` (group order always applies first), emitting a
 * `{ type: "group" }` header followed by its child `{ type: "row" }` items.
 *
 * Collapse semantics: a collapsed group emits its header only — its child rows
 * are removed from the model entirely (not hidden), so the virtualizer measures
 * and renders nothing for them. Expanding restores them.
 *
 * Expanded state is read through the `isExpanded` predicate so the live
 * controlled/uncontrolled state owned by `useDataTableGrouping` is the single
 * source of truth. When omitted (pure tests, or a static config), it falls back
 * to resolving from the config's `collapsible`/`expanded`/`defaultExpanded`.
 *
 * Empty groups (no loaded rows) are skipped unless `showEmptyGroups` is set, in
 * which case their header renders with a count of 0. The header `count` is the
 * consumer-supplied metadata count when present (e.g. a server-side total),
 * otherwise the number of loaded child rows. Keys are stable and namespaced:
 * group headers key on the group key, rows key on the row id — never an array
 * index, and never a collidable raw domain id.
 */
export const flattenGroupedRows = <TRow>(
  rows: readonly TRow[],
  grouping: DataTableGrouping<TRow>,
  getRowKey: (row: TRow) => string | number,
  isExpanded?: (groupKey: string) => boolean,
): DataTableFlatItem<TRow>[] => {
  const buckets = bucketRowsByGroup(rows, grouping.getGroupKey);
  const collapsible = grouping.collapsible === true;
  // Default predicate: non-collapsible groups are always expanded; collapsible
  // groups read the config-resolved set. The renderer supplies a live predicate.
  const resolveExpanded =
    isExpanded ??
    ((): ((groupKey: string) => boolean) => {
      if (!collapsible) return () => true;
      const expanded = resolveExpandedGroups(grouping);
      return (groupKey) => expanded.has(groupKey);
    })();
  const items: DataTableFlatItem<TRow>[] = [];

  for (const groupKey of grouping.groupOrder) {
    const bucket = buckets.get(groupKey) ?? [];
    const meta = grouping.getGroupMeta?.(groupKey);
    const hasMeta = meta?.count !== undefined;
    // A group is empty only when it has no loaded rows and no positive
    // consumer count; such groups are skipped unless explicitly shown.
    const isEmpty = bucket.length === 0 && (meta?.count ?? 0) === 0;
    if (isEmpty && grouping.showEmptyGroups !== true) continue;

    const count = hasMeta ? (meta?.count ?? 0) : bucket.length;
    const expanded = resolveExpanded(groupKey);

    items.push({
      type: "group",
      groupKey,
      key: groupFlatItemKey(groupKey),
      count,
      isExpanded: expanded,
    });

    if (!expanded) continue;
    for (const row of bucket) {
      items.push({
        type: "row",
        row,
        key: rowFlatItemKey(getRowKey(row)),
        groupKey,
      });
    }
  }

  return items;
};
