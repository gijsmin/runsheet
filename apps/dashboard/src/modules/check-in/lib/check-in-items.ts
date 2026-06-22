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
  /** Pending copies — issuable only via "Approve & issue" (item.approve + item.issue). */
  pending: number;
  /**
   * Revoked copies in scope for the active date. The shared grouper drops
   * REVOKED, so the check-in surface re-derives them here as an item-level lock.
   */
  revoked: number;
  /** Approved, not-yet-issued copy ids (direct issue targets, in allocation order). */
  issuableRecordIds: string[];
  /** Pending, not-yet-issued copy ids — the "Approve & issue" targets. */
  pendingRecordIds: string[];
  /** Issued copy ids (undo targets). */
  issuedRecordIds: string[];
};

/**
 * Why a row cannot be issued right now. `pending` = only pending copies and the
 * operator can't "Approve & issue" them (lacks item.approve/item.issue);
 * `revoked` = the copy's status; `no-permission` = an approved, issuable row the
 * operator lacks item.issue for. Attendee approval is never a reason — a pending
 * attendee's approved items stay issuable (0035).
 */
export type CheckInItemLockReason = "pending" | "revoked" | "no-permission";

export type CheckInItemsView = {
  rows: CheckInItemRowView[];
  /** Active copies for dates other than the active one (multi-date only). */
  otherDateCount: number;
  /** Total approved-unissued copies across all rows ("Issue all available"). */
  issuableTotal: number;
  issuableRecordIds: string[];
  /** Pending-unissued copy ids across all rows — folded into "Approve & issue all" when the operator can approve. */
  pendingRecordIds: string[];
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
    const pendingRecordIds = records
      .filter((copy) => copy.status === "PENDING")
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
      pending: pendingRecordIds.length,
      revoked: revokedByItem.get(group.itemId)?.count ?? 0,
      issuableRecordIds,
      pendingRecordIds,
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
      pendingRecordIds: [],
      issuedRecordIds: [],
    });
  }

  const issuableRecordIds = rows.flatMap((row) => row.issuableRecordIds);
  const pendingRecordIds = rows.flatMap((row) => row.pendingRecordIds);
  return {
    rows,
    otherDateCount,
    issuableTotal: issuableRecordIds.length,
    issuableRecordIds,
    pendingRecordIds,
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

/** Operator item permissions that gate row actions (item.issue + item.approve). */
export type CheckInItemPerms = { canIssue: boolean; canApprove: boolean };

/**
 * Whether the operator can act on this row's unissued copies right now:
 * `item.issue` plus either an approved-unissued copy (direct Issue) or a pending
 * copy they can "Approve & issue" (`item.approve`). Deliberately independent of
 * attendee approval — issuing follows each item's own status (0035).
 */
export const canIssueRow = (
  row: Pick<CheckInItemRowView, "issuable" | "pending">,
  perms: CheckInItemPerms,
): boolean =>
  perms.canIssue && (row.issuable > 0 || (perms.canApprove && row.pending > 0));

/**
 * The row's lock reason for the active operator, or `null` when the row is
 * actionable (issue, approve & issue, or undo). Precedence: issued copies are
 * always actionable (undo); approved-unissued copies need `item.issue` (else
 * `no-permission`); pending-only copies need `item.issue` + `item.approve` to
 * "Approve & issue" (else `pending`); a fully-revoked row reads `revoked`.
 * Attendee approval is never an input — a pending attendee's approved items are
 * never locked here.
 */
export const getCheckInItemLockReason = (
  row: Pick<CheckInItemRowView, "issuable" | "issued" | "pending" | "revoked">,
  perms: CheckInItemPerms,
): CheckInItemLockReason | null => {
  if (row.issued > 0) return null;
  if (row.issuable > 0) return perms.canIssue ? null : "no-permission";
  if (row.pending > 0) {
    return perms.canIssue && perms.canApprove ? null : "pending";
  }
  if (row.revoked > 0) return "revoked";
  return null;
};

/**
 * The primary issue action for a row given the operator's permissions, or `null`
 * when there is nothing to issue (locked / fully issued). `issueIds` are the
 * unissued copies the action will issue — approved first, then (when the operator
 * can approve) pending; `approveIds` is the pending subset that must be approved
 * first; `approveAndIssue` drives the "Approve & issue" vs "Issue" label.
 */
export const getCheckInItemIssue = (
  row: Pick<CheckInItemRowView, "issuableRecordIds" | "pendingRecordIds">,
  perms: CheckInItemPerms,
): {
  issueIds: string[];
  approveIds: string[];
  approveAndIssue: boolean;
} | null => {
  if (!perms.canIssue) return null;
  const approveIds = perms.canApprove ? row.pendingRecordIds : [];
  const issueIds = [...row.issuableRecordIds, ...approveIds];
  if (issueIds.length === 0) return null;
  return { issueIds, approveIds, approveAndIssue: approveIds.length > 0 };
};
