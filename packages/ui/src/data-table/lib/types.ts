import type * as React from "react";

export type DataTableSortDirection = "asc" | "desc";

export type DataTableSorting<TSort extends string = string> = {
  key: TSort;
  direction: DataTableSortDirection;
};

export type DataTableVariant = "card" | "full";

export type DataTableColumnSkeleton =
  | "text"
  | "stacked"
  | "media"
  | "badge"
  | "number";

export type DataTableColumnAlign = "left" | "center" | "right";

export type DataTableColumnDef<TRow, TSort extends string = string> = {
  id: string;
  header: React.ReactNode;
  cell: (context: { row: TRow; rowIndex: number }) => React.ReactNode;
  accessor?: ((row: TRow) => unknown) | undefined;
  sortable?: boolean | undefined;
  sortKey?: TSort | undefined;
  width?: string | undefined;
  align?: DataTableColumnAlign | undefined;
  headerClassName?: string | undefined;
  cellClassName?: string | undefined;
  className?: string | undefined;
  skeleton?: DataTableColumnSkeleton | undefined;
};

export type DataTableRowRenderProps = React.HTMLAttributes<HTMLElement> &
  Record<string, unknown> & {
    as?: React.ElementType | undefined;
  };

/**
 * Optional, opt-in virtualization config. Enabling it renders only the visible
 * slice of a flattened render model instead of mapping every loaded row.
 * DataTable stays data-source agnostic: it never fetches; `onApproachingEnd`
 * is a signal the consumer uses to load the next page.
 */
/**
 * Tonal accent for a group header, mapped to a status-tinted background by
 * `data-table-group.tsx`. Domain-neutral on purpose: DataTable never derives a
 * tone from a status; consumers (Task 10) pick the tone per group.
 */
export type DataTableGroupTone =
  | "neutral"
  | "warning"
  | "success"
  | "brand"
  | "danger";

/**
 * Domain-neutral metadata that drives a group's default header. Labels, icons,
 * tone, and counts are always supplied by the consumer — DataTable has no
 * knowledge of attendee statuses (honors the `packages/ui` no-i18n / no-gql
 * boundary: copy is a prop). When `renderGroupHeader` is provided the consumer
 * owns the header entirely and this metadata is ignored.
 */
export type DataTableGroupMeta = {
  /** Count rendered next to the label. Consumer-supplied (server or client). */
  count?: number | undefined;
  /** Status-tinted accent for the header background. */
  tone?: DataTableGroupTone | undefined;
  /** Optional leading icon node. */
  icon?: React.ReactNode | undefined;
  /** Optional trailing action node (e.g. an add button). */
  action?: React.ReactNode | undefined;
};

/**
 * Context passed to `renderGroupHeader` so a consumer can render a fully custom
 * header while still driving toggle + a11y through DataTable. `toggle` is a
 * no-op when the group is not collapsible.
 */
export type DataTableGroupHeaderContext = {
  /** The group key this header represents. */
  groupKey: string;
  /** Consumer-provided display label for the group. */
  label: React.ReactNode;
  /** Consumer-provided metadata (count, tone, icon, action). */
  meta: DataTableGroupMeta;
  /** Whether the group is currently expanded. */
  isExpanded: boolean;
  /** Whether the group can be collapsed/expanded at all. */
  collapsible: boolean;
  /** Toggles the group's expanded state; no-op when not collapsible. */
  toggle: () => void;
};

/**
 * Optional, opt-in row grouping config. Enabling it flattens rows into group
 * header + child-row items rendered through the 09a virtualizer. DataTable owns
 * none of the semantics: group order, labels, metadata, and counts are all
 * supplied here. Group order applies first; any user-selected sort applies
 * inside each group (the consumer pre-sorts `rows`), with the row id as the
 * final tie-breaker.
 */
export type DataTableGrouping<TRow> = {
  /** Master switch. When false, the table renders ungrouped rows as before. */
  enabled: boolean;
  /** Maps a row to its group key. Rows whose key is not in `groupOrder` drop. */
  getGroupKey: (row: TRow) => string;
  /** Deterministic group order. Headers render in exactly this order. */
  groupOrder: readonly string[];
  /** Display label for a group key (a translated string node from the consumer). */
  getGroupLabel: (groupKey: string) => React.ReactNode;
  /** Domain-neutral metadata (count, tone, icon, action) for a group key. */
  getGroupMeta?: ((groupKey: string) => DataTableGroupMeta) | undefined;
  /** Full custom header override; receives toggle + a11y state. */
  renderGroupHeader?:
    | ((context: DataTableGroupHeaderContext) => React.ReactNode)
    | undefined;
  /** When true, headers expose a toggle, `aria-expanded`, and keyboard support. */
  collapsible?: boolean | undefined;
  /** Uncontrolled initial expanded set. Defaults to every group expanded. */
  defaultExpanded?: readonly string[] | undefined;
  /** Controlled expanded set. When provided, `onExpandedChange` should be too. */
  expanded?: readonly string[] | undefined;
  /** Fired with the next expanded set when a collapsible header toggles. */
  onExpandedChange?: ((expanded: string[]) => void) | undefined;
  /** Whether empty groups (no loaded rows) still render a header. Default false. */
  showEmptyGroups?: boolean | undefined;
};

export type DataTableVirtualization<TRow> = {
  /** Master switch. When false, the table renders every loaded row as before. */
  enabled: boolean;
  /** Estimated row height in px, refined by measurement when a layout exists. */
  estimateRowHeight?: number | undefined;
  /** Estimated group-header height in px (consumed by grouping in Task 09b). */
  estimateGroupHeaderHeight?: number | undefined;
  /** Rows rendered beyond the visible window on each side. */
  overscan?: number | undefined;
  /** Stable per-row key source; defaults to the instance `getRowId`. */
  getRowKey?: ((row: TRow) => string | number) | undefined;
  /**
   * Externally-owned scroll container. When omitted the table manages its own
   * scroll element. The ref may be null before mount; virtualization falls back
   * to rendering all loaded rows until a scroll element exists.
   */
  scrollContainerRef?: React.RefObject<HTMLElement | null> | undefined;
  /**
   * Stable identity of the current result set (filter/search/sort signature).
   * The measurement cache + scroll reset only when this value changes, so
   * appending a page must keep it stable while changing the filter must not.
   */
  resultSetKey?: string | number | undefined;
  /** How close to the end (in flattened items) triggers `onApproachingEnd`. */
  loadMoreThreshold?: number | undefined;
  /** Whether more rows can be loaded; gates the `onApproachingEnd` signal. */
  hasMore?: boolean | undefined;
  /** Fired when the visible window nears the end of the loaded range. */
  onApproachingEnd?: (() => void) | undefined;
};

export type DataTableInstance<TRow, TSort extends string = string> = {
  name?: string | undefined;
  rows: readonly TRow[];
  columns: readonly DataTableColumnDef<TRow, TSort>[];
  totalCount: number | null;
  isInitialLoading: boolean;
  error: unknown;
  sorting?: DataTableSorting<TSort> | undefined;
  onSortingChange?: ((sorting: DataTableSorting<TSort>) => void) | undefined;
  refetch?: (() => void | Promise<void>) | undefined;
  getRowId: (row: TRow) => string | number;
  rowComponent?: React.ElementType | undefined;
  getRowProps?: ((row: TRow) => DataTableRowRenderProps) | undefined;
  mobileRow?:
    | ((context: { row: TRow; rowIndex: number }) => React.ReactNode)
    | undefined;
  rowClassName?: string | undefined;
  mobileRowClassName?: string | undefined;
  headerClassName?: string | undefined;
  showHeader?: boolean | undefined;
  skeletonRowCount: number;
  virtualization?: DataTableVirtualization<TRow> | undefined;
  grouping?: DataTableGrouping<TRow> | undefined;
};
