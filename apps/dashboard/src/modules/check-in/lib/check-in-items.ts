import {
  type DetailItemSource,
  groupAttendeeDetailItems,
} from "@/modules/attendees/lib/attendee-detail-items";

/** One item group scoped to the active check-in date, with its issue targets. */
export type CheckInItemRowView = {
  groupKey: string;
  itemId: string;
  name: string;
  icon: string | null;
  color: string | null;
  /** Drives the scope chip (hidden for single-date events). */
  scope: "event-level" | "active-date";
  /** Active (pending + approved) copies valid for the active date. */
  assigned: number;
  /** Approved copies already issued. */
  issued: number;
  /** Approved copies not yet issued — the issue targets. */
  issuable: number;
  /** Pending copies (locked until approved). */
  pending: number;
  /**
   * Revoked copies in scope for the active date. The shared grouper drops
   * REVOKED, so the check-in surface re-derives them here as an item-level lock.
   */
  revoked: number;
  /** Approved, not-yet-issued copy ids (issue targets, in allocation order). */
  issuableRecordIds: string[];
  /** Issued copy ids (undo targets). */
  issuedRecordIds: string[];
};

/**
 * Why a row cannot be issued right now. Item-level locks (`pending`/`revoked`)
 * come from the copy's own status; `no-permission` is the operator lacking the
 * issue permission on an otherwise-issuable row. Attendee approval is never a
 * reason — a pending attendee's approved items stay issuable (0035).
 */
export type CheckInItemLockReason = "pending" | "revoked" | "no-permission";

export type CheckInItemsView = {
  rows: CheckInItemRowView[];
  /** Active copies for dates other than the active one (multi-date only). */
  otherDateCount: number;
  /** Total approved-unissued copies across all rows ("Issue all available"). */
  issuableTotal: number;
  issuableRecordIds: string[];
};

/**
 * Builds the active-date items view from raw assigned-item records, reusing the
 * shared attendee-detail grouper (one parent per item, per-date allocations).
 * An allocation is in scope when it is event-level (no date) or matches the
 * active date; copies on other dates are summarised as `otherDateCount`.
 */
export const buildCheckInItems = (
  items: readonly DetailItemSource[],
  context: { activeDateId: string | null; single: boolean },
): CheckInItemsView => {
  const rows: CheckInItemRowView[] = [];
  let otherDateCount = 0;

  // Revoked copies valid for the active date, grouped by item. The shared
  // grouper drops REVOKED, so the check-in surface re-derives them here so an
  // operator sees *why* a copy is gone instead of it silently vanishing.
  const revokedByItem = new Map<
    string,
    {
      count: number;
      name: string;
      icon: string | null;
      color: string | null;
      hasDate: boolean;
    }
  >();
  for (const record of items) {
    if (record.status !== "REVOKED") continue;
    if (!isValidForActiveDate(record.eventDate?.id ?? null, context)) continue;
    const existing = revokedByItem.get(record.item.id);
    if (existing) {
      existing.count += 1;
      existing.hasDate ||= record.eventDate?.id != null;
    } else {
      revokedByItem.set(record.item.id, {
        count: 1,
        name: record.item.name,
        icon: record.item.icon ?? null,
        color: record.item.color ?? null,
        hasDate: record.eventDate?.id != null,
      });
    }
  }

  for (const group of groupAttendeeDetailItems(items)) {
    const inScope = group.allocations.filter((allocation) =>
      isValidForActiveDate(allocation.eventDateId, context),
    );
    otherDateCount += group.allocations
      .filter(
        (allocation) => !isValidForActiveDate(allocation.eventDateId, context),
      )
      .reduce((sum, allocation) => sum + allocation.count, 0);
    if (inScope.length === 0) continue;

    const records = inScope.flatMap((allocation) => allocation.records);
    const issuableRecordIds = records
      .filter((copy) => copy.status === "APPROVED" && copy.issuedAt == null)
      .map((copy) => copy.id);
    const issuedRecordIds = records
      .filter((copy) => copy.issuedAt != null)
      .map((copy) => copy.id);

    rows.push({
      groupKey: group.groupKey,
      itemId: group.itemId,
      name: group.name,
      icon: group.icon,
      color: group.color,
      scope:
        !context.single && inScope.some((a) => a.eventDateId !== null)
          ? "active-date"
          : "event-level",
      assigned: records.length,
      issued: issuedRecordIds.length,
      issuable: issuableRecordIds.length,
      pending: records.filter((copy) => copy.status === "PENDING").length,
      revoked: revokedByItem.get(group.itemId)?.count ?? 0,
      issuableRecordIds,
      issuedRecordIds,
    });
    revokedByItem.delete(group.itemId);
  }

  // Items whose only in-scope copies are revoked surface as zero-issuable,
  // locked rows so the revocation is visible rather than silently dropped.
  for (const [itemId, revoked] of revokedByItem) {
    rows.push({
      groupKey: itemId,
      itemId,
      name: revoked.name,
      icon: revoked.icon,
      color: revoked.color,
      scope: !context.single && revoked.hasDate ? "active-date" : "event-level",
      assigned: 0,
      issued: 0,
      issuable: 0,
      pending: 0,
      revoked: revoked.count,
      issuableRecordIds: [],
      issuedRecordIds: [],
    });
  }

  const issuableRecordIds = rows.flatMap((row) => row.issuableRecordIds);
  return {
    rows,
    otherDateCount,
    issuableTotal: issuableRecordIds.length,
    issuableRecordIds,
  };
};

const isValidForActiveDate = (
  eventDateId: string | null,
  context: { activeDateId: string | null; single: boolean },
): boolean =>
  context.single ||
  context.activeDateId === null ||
  eventDateId === null ||
  eventDateId === context.activeDateId;

/**
 * Whether the operator can issue this row right now: they hold the issue
 * permission AND the row has approved, not-yet-issued copies (`issuable`
 * already encodes approved + valid-for-active-date + not-issued). Deliberately
 * independent of attendee approval — issuing follows each item's own status.
 */
export const canIssueRow = (
  row: Pick<CheckInItemRowView, "issuable">,
  canIssue: boolean,
): boolean => canIssue && row.issuable > 0;

/**
 * The row's lock reason for the active operator, or `null` when the row is
 * actionable (issue or undo). Item-level locks win first: a row with no
 * issuable/issued copies is `pending` (then `revoked`); an otherwise-issuable
 * row the operator can't act on reads as `no-permission`. Attendee approval is
 * never an input, so a pending attendee's approved items are never locked here.
 */
export const getCheckInItemLockReason = (
  row: Pick<CheckInItemRowView, "issuable" | "issued" | "pending" | "revoked">,
  canIssue: boolean,
): CheckInItemLockReason | null => {
  const actionable = row.issuable > 0 || row.issued > 0;
  if (!actionable) {
    if (row.pending > 0) return "pending";
    if (row.revoked > 0) return "revoked";
    return null;
  }
  if (row.issued === 0 && row.issuable > 0 && !canIssue) return "no-permission";
  return null;
};
