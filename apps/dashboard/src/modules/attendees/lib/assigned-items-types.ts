/**
 * Domain view-model types for the attendee assigned-items experience.
 *
 * These are pure (no React, no GraphQL) so the grouping / summary / filtering /
 * orchestration helpers and their unit tests can use them directly. The live
 * dashboard only ever populates the foundation fields (`0029`: id, status,
 * createdAt, item, eventDate). The optional `issue` / `downloadable` fields are
 * **not persisted** today — they are capability-gated and only ever set from
 * isolated Storybook mock data, so the UI is ready for the future Check-in /
 * Briefing specs without inventing persisted fields here.
 */

/** Assigned-item lifecycle status (GraphQL `AssignedItemStatus`, uppercase). */
export type AssignedItemStatus =
  | "PENDING"
  | "APPROVED"
  | "DECLINED"
  | "REVOKED";

/** Minimal item shape used across the assigned-items UI. */
export type AssignedItemItem = {
  id: string;
  name: string;
  description?: string | null;
  /**
   * Display category label. In production this is the humanized GraphQL
   * `ItemCategory`; stories may pass design-accurate labels ("Wristband",
   * "Ticket", "Meal", …) since it is rendered as text only.
   */
  category: string;
  color?: string | null;
  icon?: string | null;
};

/** Event-date scope for an assigned item (null = not date-specific). */
export type AssignedItemEventDate = {
  id: string;
  name?: string | null;
  startsAt: string;
  endsAt?: string | null;
} | null;

/**
 * Issue/fulfillment info for a single copy. **Mock-only** — never persisted in
 * `0029`; owned by the future Check-in spec. Capability-gated in the UI.
 */
type AssignedItemIssue = {
  issuedAt: string;
  issuedByName: string;
};

/**
 * Downloadable-file info for a single copy. **Mock-only** — never persisted in
 * `0029`; owned by the future Briefing spec. Capability-gated in the UI.
 */
type AssignedItemDownloadable = {
  /** Whether a download is currently available for this copy. */
  available: boolean;
};

/** One assigned-item row (one copy = one `assigned_items` row). */
export type AssignedItemCopy = {
  id: string;
  status: AssignedItemStatus;
  createdAt: string;
  updatedAt?: string | null;
  /** Formatted assigner name ("Jules R."), or null when `createdBy` is absent. */
  assignedByName?: string | null;
  /** Soft-delete marker; deleted copies are excluded from grouping. */
  deletedAt?: string | null;
  /** Mock-only fulfillment info (see {@link AssignedItemIssue}). */
  issue?: AssignedItemIssue | null;
  /** Mock-only downloadable info (see {@link AssignedItemDownloadable}). */
  downloadable?: AssignedItemDownloadable | null;
};

/** Input to the grouping helper: a copy plus its item and date scope. */
export type GroupableAssignedItem = AssignedItemCopy & {
  item: AssignedItemItem;
  eventDate: AssignedItemEventDate;
};

/** Per-status counts within a grouped row. */
export type StatusSummary = {
  total: number;
  byStatus: Record<AssignedItemStatus, number>;
  /** The most common status in the group (ties resolve by lifecycle order). */
  dominant: AssignedItemStatus;
  /** True when more than one distinct status is present. */
  mixed: boolean;
};

/** Derived group status; MIXED never comes from GraphQL. */
export type AssignedItemGroupStatus = AssignedItemStatus | "MIXED";

/** Aggregate issue/fulfillment info for a grouped row (mock-only data). */
export type IssueSummary = {
  /** Number of copies in the group that are issued. */
  issuedCount: number;
  /** Total copies in the group. */
  total: number;
  /** Most recent issue event in the group, if any. */
  latest: AssignedItemIssue | null;
};

/** Aggregate downloadable info for a grouped row (mock-only data). */
export type DownloadableSummary = {
  /** Number of copies that can currently be downloaded. */
  availableCount: number;
  /** Total copies in the group. */
  total: number;
};

/** A status/issued bucket inside one item context. */
export type AssignedItemVariant = {
  /** Stable key: item id + context id + status + optional issued bucket. */
  key: string;
  itemId: string;
  /** Event-date id, or null for not-date-specific assignments. */
  contextId: string | null;
  contextLabel: string;
  eventDate: AssignedItemEventDate;
  status: AssignedItemStatus;
  /** Number of copies (= number of underlying assigned item rows). */
  quantity: number;
  /** Number of issued copies when issued data exists. */
  issued: number;
  /** True when at least one record in this data set exposes issue data. */
  issuedDataAvailable: boolean;
  /** Inline quantity edits are safe for this exact variant. */
  editable: boolean;
  /** The underlying records, newest first. */
  records: AssignedItemCopy[];
  createdAt: string;
  updatedAt: string;
  assignedByName: string | null;
};

/** One date/context block, containing one or more status rows. */
export type AssignedItemContextGroup = {
  key: string;
  contextId: string | null;
  contextLabel: string;
  eventDate: AssignedItemEventDate;
  totalAssigned: number;
  totalIssued: number;
  variants: AssignedItemVariant[];
};

/**
 * One item/accreditation group. Raw assigned item rows stay available through
 * `records`/`copies`; variants are derived UI buckets only.
 */
export type AssignedItemGroupRow = {
  /** Stable key: item id. */
  key: string;
  item: AssignedItemItem;
  /** Compatibility date alias for legacy inspect/edit helpers; null for multi-context groups. */
  eventDate: AssignedItemEventDate;
  /** Number of copies (= number of underlying assigned item rows). */
  quantity: number;
  totalAssigned: number;
  totalIssued: number;
  issuedDataAvailable: boolean;
  contextCount: number;
  status: AssignedItemGroupStatus;
  variants: AssignedItemVariant[];
  contexts: AssignedItemContextGroup[];
  /** The underlying copies, newest first. */
  copies: AssignedItemCopy[];
  /** Alias for `copies`, naming the raw assignment records for detail drawers. */
  records: AssignedItemCopy[];
  statusSummary: StatusSummary;
  /** Present only when any copy carries mock issue data. */
  issueSummary: IssueSummary | null;
  /** Present only when any copy carries mock downloadable data. */
  downloadableSummary: DownloadableSummary | null;
  /** Earliest copy creation time in the group (ISO). */
  createdAt: string;
  /** Latest copy update/creation time in the group (ISO). */
  updatedAt: string;
  /** Assigner of the earliest copy (pairs with `createdAt`), or null. */
  assignedByName: string | null;
  /** Variant keys that matched the active filter/search, if any filter exists. */
  matchedVariantKeys?: readonly string[] | undefined;
};

/**
 * Presentational capability flags. Default to production-safe values in the
 * container; stories flip them on to exercise the full design. They never
 * change backend behavior — they only gate UI that has no real mutation/data
 * behind it yet.
 */
export type AssignedItemsCapabilities = {
  /** Show approve affordances ("Save & approve"). Default false. */
  canApproveAssignments: boolean;
  /**
   * Show the approval-lifecycle row actions (approve/decline/revoke/restore)
   * in the Items-tab More menu. Backed by the real `item.approve` permission;
   * default false. Distinct from `canApproveAssignments`, which gates the
   * (still-mock) "approve on assign" affordance.
   */
  canManageApprovals: boolean;
  /** Show issue sublines / issued counts. Default false. */
  issuingEnabled: boolean;
  /** Show download icons / "Download all" / per-copy download. Default false. */
  downloadEnabled: boolean;
};

export const PRODUCTION_CAPABILITIES: AssignedItemsCapabilities = {
  canApproveAssignments: false,
  canManageApprovals: false,
  issuingEnabled: false,
  downloadEnabled: false,
};

/** Filter chip identifiers for the Items tab toolbar. */
export type AssignedItemsFilterKey =
  | "all"
  | "pending"
  | "approved"
  | "declined"
  | "issued"
  | "mixed"
  | "downloadable"
  | "revoked";

/** Active filter state for the Items tab. */
export type AssignedItemsFilter = {
  search: string;
  status: AssignedItemsFilterKey;
  /** Selected event-date ids (empty = no date filter). */
  eventDateIds: readonly string[];
};

/** The Items-tab summary counts. */
export type AssignedItemsSummary = {
  totalTypes: number;
  visibleTypes: number;
  totalAssigned: number;
  visibleAssigned: number;
  pendingReview: number;
  filtered: boolean;
};

/** An event date option for the date selector. */
export type EventDateOption = {
  id: string;
  /** Full accessible label, e.g. "Fri Jun 21" or a named date. */
  label: string;
  /** Optional secondary label, e.g. "Saturday" / "Load-in". */
  sublabel?: string | null;
  /** Short uppercased weekday for the chip/grid, e.g. "FRI" (null for named dates). */
  weekday?: string | null;
  /** Compact day label for the chip/grid, e.g. "21 Jun" (falls back to `label`). */
  dayLabel?: string | null;
  /** Whether this is a show day (drives the many-date "Show days" filter). */
  isShowDay?: boolean;
};

/** A preset multi-date range (e.g. "Full weekend", "Full event"). */
export type EventDateRangeOption = {
  id: string;
  label: string;
  sublabel?: string | null;
  /** Event-date ids the range expands to. */
  eventDateIds: readonly string[];
};

/** An item the attendee can be assigned, with its valid dates for scoping. */
export type AssignableItemOption = {
  id: string;
  name: string;
  category?: string | null;
  icon?: string | null;
  color?: string | null;
  /**
   * Item configuration sort order (GraphQL `Item.sortOrder`). Drives the row
   * order in the create-attendee items matrix. Optional so isolated
   * stories/tests can omit it (they fall back to name → id ordering).
   */
  sortOrder?: number;
  /** Whether the item is date-specific (drives the date control's presence). */
  supportsDates: boolean;
  /** Valid event dates for this item (empty when not date-specific). */
  dates: readonly EventDateOption[];
};
