/**
 * Pure two-level grouping/summary helpers for the attendee detail page's
 * assigned items.
 *
 * Raw assigned-item records (one row = one copy) are collapsed into one parent
 * row per logical item, each carrying its **date allocations** — one allocation
 * per event date (plus an optional not-date-specific allocation). So an
 * attendee with "Drink Tokens" on two show days is one parent row with two
 * allocation chips, not two rows.
 *
 * No React, no GraphQL: the view-model adapter feeds the real records in and
 * these are unit-tested directly. One row = one copy (no quantity field;
 * quantity = N copies); issuance is derived per copy from `issuedAt` (0035, see
 * `isCopyIssued` / `isCopyIssuable`).
 */

/** Allocation key suffix for copies that are not scoped to a specific event date. */
const NO_DATE_KEY = "no-date";

/** Active assigned-item statuses — the only ones grouped, displayed, or counted. */
type ActiveAssignedItemStatus = "PENDING" | "APPROVED";

/** A single active copy kept on its allocation for quick editing. */
export type AssignedItemCopyRef = {
  id: string;
  status: ActiveAssignedItemStatus;
  /**
   * Issued timestamp (0035); nullish = not issued. Only approved copies can be
   * issued. Optional so the grouper's pre-0035 callers/fixtures stay valid.
   */
  issuedAt?: string | null;
};

/** A copy is issued once it carries an `issuedAt` (only approved copies can be). */
export const isAssignedItemCopyIssued = (
  record: Pick<AssignedItemCopyRef, "issuedAt">,
): boolean => record.issuedAt != null;

/** A copy is issuable when approved and not yet issued (0035 issue eligibility). */
export const isAssignedItemCopyIssuable = (
  record: AssignedItemCopyRef,
): boolean => record.status === "APPROVED" && record.issuedAt == null;

/**
 * Minimal shape the grouper needs from a raw assigned-item record. The real
 * `AttendeeDetailRecord["assignedItems"][number]` is structurally compatible
 * (it carries these fields and more).
 */
export type DetailItemSource = {
  id: string;
  status: "PENDING" | "APPROVED" | "DECLINED" | "REVOKED";
  item: {
    id: string;
    name: string;
    category?: string | null;
    color?: string | null;
    icon?: string | null;
  };
  eventDate?: {
    id: string;
    name?: string | null;
    startsAt?: string | null;
    isShowDay?: boolean | null;
  } | null;
  /** Issued timestamp (0035 `AssignedItem.issuedAt`); null/absent = not issued. */
  issuedAt?: string | null;
  /**
   * Audit fields (optional — the live `AssignedItem` fragment carries them).
   * Feed the cell popover's "Last updated by {name} · {date}". The API has no
   * `updatedBy`, so the author is the most-recently-touched copy's `createdBy`.
   */
  createdAt?: string | null;
  updatedAt?: string | null;
  createdBy?: { firstName?: string | null; lastName?: string | null } | null;
};

/**
 * One date allocation within a parent item group: the active copies of an item
 * scoped to a single event date (or not-date-specific). Backs one allocation
 * chip + its inline quantity editor.
 */
export type AssignedItemAllocation = {
  /** Stable key `itemId::eventDateId` (or `itemId::no-date`) — the React key + edit target. */
  allocationKey: string;
  eventDateId: string | null;
  /** Chip label, e.g. "Show Day 1" — null for the not-date-specific allocation. */
  eventDateLabel: string | null;
  /** Raw start (ISO) for date-first grouping/sorting — null for the not-date-specific allocation. */
  eventDateStartsAt: string | null;
  /** Whether this allocation's date is a show day (false for not-date-specific). Drives the date-group accent. */
  eventDateIsShowDay: boolean;
  count: number;
  approvedCount: number;
  pendingCount: number;
  /** Approved copies already issued (0035). Optional — populated by the grouper. */
  issuedCount?: number;
  /** Approved, not-yet-issued copies — the issue targets (0035). Optional — populated by the grouper. */
  issuableCount?: number;
  /** Active copies in this allocation — the source of count + the edit/remove targets. */
  records: AssignedItemCopyRef[];
  /**
   * Most-recent `updatedAt` (fallback `createdAt`) across this allocation's
   * copies; null when unknown. Optional so draft/fixture allocations may omit
   * it (the grouper always populates it from real records).
   */
  lastUpdatedAt?: string | null;
  /** Display name of that copy's author; null when unknown. */
  lastUpdatedBy?: string | null;
};

/** One parent item group: a logical item with its per-date allocations. */
export type AssignedItemGroup = {
  /** Stable parent key = item id (also the React key + busy key). */
  groupKey: string;
  itemId: string;
  name: string;
  category: string | null;
  icon: string | null;
  color: string | null;
  /** Total active copies across all allocations (the displayed "assigned" count). */
  totalCount: number;
  approvedCount: number;
  pendingCount: number;
  /** Approved copies already issued across all allocations (0035). Optional — populated by the grouper. */
  issuedCount?: number;
  /** Approved, not-yet-issued copies — the issue targets (0035). Optional — populated by the grouper. */
  issuableCount?: number;
  /** Headline tone: `approved` only when every allocation is fully approved. */
  status: "pending" | "approved";
  allocations: AssignedItemAllocation[];
};

const isActive = (
  status: DetailItemSource["status"],
): status is ActiveAssignedItemStatus =>
  status === "PENDING" || status === "APPROVED";

/**
 * Headline status for a group/allocation: `pending` if any active copy is
 * pending (needs attention), otherwise `approved`. There is no issued/redeemed
 * tone — the real API does not support it.
 */
export const getAttendeeDetailItemStatus = (counts: {
  approvedCount: number;
  pendingCount: number;
}): "pending" | "approved" =>
  counts.pendingCount > 0 ? "pending" : "approved";

type AllocationAccumulator = {
  allocationKey: string;
  eventDateId: string | null;
  eventDateName: string | null;
  eventDateStartsAt: string | null;
  eventDateIsShowDay: boolean;
  records: AssignedItemCopyRef[];
  approvedCount: number;
  pendingCount: number;
  issuedCount: number;
  issuableCount: number;
  lastUpdatedAt: string | null;
  lastUpdatedBy: string | null;
};

type GroupAccumulator = {
  itemId: string;
  name: string;
  category: string | null;
  color: string | null;
  icon: string | null;
  allocations: Map<string, AllocationAccumulator>;
  approvedCount: number;
  pendingCount: number;
  issuedCount: number;
  issuableCount: number;
};

/** Nulls/empty sort last; ISO + names compare lexicographically (locale-stable). */
const compareText = (
  a: string | null | undefined,
  b: string | null | undefined,
): number => {
  if (a === b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return a < b ? -1 : 1;
};

/** "First Last" from an author, or null when no usable name is present. */
const formatAuthor = (
  createdBy: DetailItemSource["createdBy"],
): string | null => {
  if (!createdBy) return null;
  const name = [createdBy.firstName, createdBy.lastName]
    .filter((part): part is string => Boolean(part?.trim()))
    .join(" ")
    .trim();
  return name || null;
};

/** Stable per-allocation key: `itemId::eventDateId` (or `itemId::no-date`). */
export const allocationKeyFor = (
  itemId: string,
  eventDateId: string | null,
): string => `${itemId}::${eventDateId ?? NO_DATE_KEY}`;

/**
 * Declined/revoked unit-record ids per allocation, in input (creation) order.
 * These are the REACTIVATION candidates: raising an allocation's approved
 * quantity restores these rows (oldest first, via `approveAssignedItems`)
 * before assigning new copies, so the row identity — and any future per-unit
 * credential attached to it (e.g. a ticket barcode) — survives a decline/
 * revoke + re-grant cycle. Excluded from all display/counts (see
 * `groupAttendeeDetailItems`).
 */
export const getReactivatableAssignedItemIds = (
  records: readonly DetailItemSource[],
): ReadonlyMap<string, readonly string[]> => {
  const byAllocation = new Map<string, string[]>();
  for (const record of records) {
    if (record.status !== "DECLINED" && record.status !== "REVOKED") continue;
    const key = allocationKeyFor(record.item.id, record.eventDate?.id ?? null);
    const ids = byAllocation.get(key);
    if (ids) ids.push(record.id);
    else byAllocation.set(key, [record.id]);
  }
  return byAllocation;
};

/**
 * Collapses raw assigned-item records into one parent group per item, each with
 * its date allocations.
 *
 * - Only PENDING/APPROVED copies are grouped; DECLINED/REVOKED are excluded from
 *   display and counts. A group/allocation with no active copies disappears.
 * - Parent key is `item.id`; allocation key is `item.id` + `eventDate.id` (real
 *   API exposes no variant/location). Same-name/different-id items never merge;
 *   the same item on different dates becomes separate allocations under one parent.
 * - Groups sort by category, then name; allocations sort by event-date start
 *   (the not-date-specific allocation sorts last).
 */
export const groupAttendeeDetailItems = (
  records: readonly DetailItemSource[],
): AssignedItemGroup[] => {
  const groups = new Map<string, GroupAccumulator>();

  for (const record of records) {
    if (!isActive(record.status)) continue;
    const itemId = record.item.id;
    const eventDateId = record.eventDate?.id ?? null;
    const allocationKey = allocationKeyFor(itemId, eventDateId);

    let group = groups.get(itemId);
    if (!group) {
      group = {
        itemId,
        name: record.item.name,
        category: record.item.category ?? null,
        color: record.item.color ?? null,
        icon: record.item.icon ?? null,
        allocations: new Map(),
        approvedCount: 0,
        pendingCount: 0,
        issuedCount: 0,
        issuableCount: 0,
      };
      groups.set(itemId, group);
    }

    let allocation = group.allocations.get(allocationKey);
    if (!allocation) {
      allocation = {
        allocationKey,
        eventDateId,
        eventDateName: record.eventDate?.name ?? null,
        eventDateStartsAt: record.eventDate?.startsAt ?? null,
        eventDateIsShowDay: record.eventDate?.isShowDay ?? false,
        records: [],
        approvedCount: 0,
        pendingCount: 0,
        issuedCount: 0,
        issuableCount: 0,
        lastUpdatedAt: null,
        lastUpdatedBy: null,
      };
      group.allocations.set(allocationKey, allocation);
    }

    const issuedAt = record.issuedAt ?? null;
    allocation.records.push({ id: record.id, status: record.status, issuedAt });
    if (record.status === "APPROVED") {
      allocation.approvedCount += 1;
      group.approvedCount += 1;
      // Among approved copies, issued vs issuable (not-yet-issued) split (0035).
      if (issuedAt !== null) {
        allocation.issuedCount += 1;
        group.issuedCount += 1;
      } else {
        allocation.issuableCount += 1;
        group.issuableCount += 1;
      }
    } else {
      allocation.pendingCount += 1;
      group.pendingCount += 1;
    }

    // Track the most-recently-touched copy (ISO strings compare lexicographically).
    const recordUpdatedAt = record.updatedAt ?? record.createdAt ?? null;
    if (
      recordUpdatedAt &&
      (allocation.lastUpdatedAt === null ||
        recordUpdatedAt > allocation.lastUpdatedAt)
    ) {
      allocation.lastUpdatedAt = recordUpdatedAt;
      allocation.lastUpdatedBy = formatAuthor(record.createdBy);
    }
  }

  return [...groups.values()]
    .sort(
      (a, b) =>
        compareText(a.category, b.category) || compareText(a.name, b.name),
    )
    .map((group): AssignedItemGroup => {
      const allocations = [...group.allocations.values()]
        .sort((a, b) => compareText(a.eventDateStartsAt, b.eventDateStartsAt))
        .map(
          (allocation): AssignedItemAllocation => ({
            allocationKey: allocation.allocationKey,
            eventDateId: allocation.eventDateId,
            eventDateLabel: allocation.eventDateName,
            eventDateStartsAt: allocation.eventDateStartsAt,
            eventDateIsShowDay: allocation.eventDateIsShowDay,
            count: allocation.records.length,
            approvedCount: allocation.approvedCount,
            pendingCount: allocation.pendingCount,
            issuedCount: allocation.issuedCount,
            issuableCount: allocation.issuableCount,
            records: allocation.records,
            lastUpdatedAt: allocation.lastUpdatedAt,
            lastUpdatedBy: allocation.lastUpdatedBy,
          }),
        );
      return {
        groupKey: group.itemId,
        itemId: group.itemId,
        name: group.name,
        category: group.category,
        icon: group.icon,
        color: group.color,
        totalCount: group.approvedCount + group.pendingCount,
        approvedCount: group.approvedCount,
        pendingCount: group.pendingCount,
        issuedCount: group.issuedCount,
        issuableCount: group.issuableCount,
        status: getAttendeeDetailItemStatus(group),
        allocations,
      };
    });
};

/** Active-assigned totals across parent groups — drives the assigned-items summary line. */
export type AssignedItemsSummary = {
  /** Distinct item types assigned (= number of parent groups). The "N items" count. */
  items: number;
  /** Total active assigned copies (NOT the number of parent groups). The "M units" count. */
  total: number;
  approved: number;
  pending: number;
  /** Approved copies already issued across all groups (0035). Optional — populated by the grouper. */
  issued?: number;
  /** Approved, not-yet-issued copies across all groups (0035). Optional — populated by the grouper. */
  issuable?: number;
};

export const summarizeAttendeeDetailItems = (
  groups: readonly AssignedItemGroup[],
): AssignedItemsSummary =>
  groups.reduce<AssignedItemsSummary>(
    (acc, group) => ({
      items: acc.items + 1,
      total: acc.total + group.totalCount,
      approved: acc.approved + group.approvedCount,
      pending: acc.pending + group.pendingCount,
      issued: (acc.issued ?? 0) + (group.issuedCount ?? 0),
      issuable: (acc.issuable ?? 0) + (group.issuableCount ?? 0),
    }),
    { items: 0, total: 0, approved: 0, pending: 0, issued: 0, issuable: 0 },
  );
