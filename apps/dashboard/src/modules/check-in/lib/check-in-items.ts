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
  /** Approved, not-yet-issued copy ids (issue targets, in allocation order). */
  issuableRecordIds: string[];
  /** Issued copy ids (undo targets). */
  issuedRecordIds: string[];
};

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
      issuableRecordIds,
      issuedRecordIds,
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
