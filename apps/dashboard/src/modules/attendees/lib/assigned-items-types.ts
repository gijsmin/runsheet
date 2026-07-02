/**
 * Domain view-model types for the attendee assigned-items experience.
 *
 * These are pure (no React, no GraphQL) so the assignment helpers and their
 * unit tests can use them directly.
 */

/** Assigned-item lifecycle status (GraphQL `AssignedItemStatus`, uppercase). */
export type AssignedItemStatus =
  | "PENDING"
  | "APPROVED"
  | "DECLINED"
  | "REVOKED";

/** Issue/fulfillment info for a single copy (persisted `issuedAt`, 0035). */
type AssignedItemIssue = {
  issuedAt: string;
};

/** One assigned-item row (one copy = one `assigned_items` row). */
export type AssignedItemCopy = {
  id: string;
  status: AssignedItemStatus;
  createdAt: string;
  /** Issue/fulfillment info (see {@link AssignedItemIssue}). */
  issue?: AssignedItemIssue | null;
};

/** An event date option for the date selector. */
export type EventDateOption = {
  id: string;
  /** Full accessible label, e.g. "Fri Jun 21" or a named date. */
  label: string;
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
