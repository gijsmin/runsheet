import { useMemo } from "react";
import { flattenGroupedRows } from "../lib/grouping";
import type { DataTableInstance } from "../lib/types";
import { type DataTableFlatItem, flattenRows } from "../lib/virtualization";
import {
  type DataTableGroupingState,
  useDataTableGrouping,
} from "./use-data-table-grouping";

/**
 * Computes the flattened render model for an instance plus its grouping state.
 * When grouping is enabled the model interleaves group headers with their child
 * rows (collapsed groups contribute only a header); otherwise it is a 1:1 row
 * model. Shared by every render path (static/virtual, desktop/mobile) so the
 * model and collapse semantics live in one place.
 */
export const useDataTableFlatItems = <TRow, TSort extends string>(
  instance: DataTableInstance<TRow, TSort>,
): {
  flatItems: DataTableFlatItem<TRow>[];
  grouping: DataTableGroupingState;
} => {
  const grouping = useDataTableGrouping(instance.grouping);
  const getRowKey = instance.virtualization?.getRowKey ?? instance.getRowId;
  const groupingConfig = instance.grouping;

  const flatItems = useMemo<DataTableFlatItem<TRow>[]>(() => {
    if (grouping.enabled && groupingConfig) {
      // Pass the hook's live `isExpanded` so collapse/expand drives the model;
      // `grouping` identity changes when the expanded set changes, re-flattening.
      return flattenGroupedRows(
        instance.rows,
        groupingConfig,
        getRowKey,
        grouping.isExpanded,
      );
    }
    return flattenRows(instance.rows, getRowKey);
  }, [instance.rows, getRowKey, grouping, groupingConfig]);

  return { flatItems, grouping };
};
