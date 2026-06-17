/**
 * Domain view-model types for the attendee assigned-items experience.
 *
 * These are pure (no React, no GraphQL) so the assignment helpers and their
 * unit tests can use them directly. The live dashboard only ever populates the
 * foundation fields (`0029`: id, status, createdAt, item, eventDate). The
 * optional `issue` / `downloadable` fields are **not persisted** today — they
 * are capability-gated and only ever set from isolated Storybook mock data, so
 * the UI is ready for the future Check-in / Briefing specs without inventing
 * persisted fields here.
 */

/** Assigned-item lifecycle status (GraphQL `AssignedItemStatus`, uppercase). */
export type AssignedItemStatus =
  | "PENDING"
  | "APPROVED"
  | "DECLINED"
  | "REVOKED";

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
  /** Soft-delete marker for the assigned copy. */
  deletedAt?: string | null;
  /** Mock-only fulfillment info (see {@link AssignedItemIssue}). */
  issue?: AssignedItemIssue | null;
  /** Mock-only downloadable info (see {@link AssignedItemDownloadable}). */
  downloadable?: AssignedItemDownloadable | null;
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
