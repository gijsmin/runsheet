/**
 * Pure grouping/summary helpers for the attendee detail page's assigned items.
 *
 * The detail page used to render one row per raw assigned-item record, so an
 * attendee with 25 identical copies showed 25 near-duplicate rows. These
 * helpers collapse the raw records into one row per logical item — keyed by
 * item **and** event date — and derive the counts/status the row renders.
 *
 * No React, no GraphQL: the view-model adapter feeds the real records in and
 * these are unit-tested directly. Foundation-only by design — the real API has
 * no issued/redeemed status and no quantity field (quantity = N copies), so we
 * never compute issuance here.
 */

/** Group bucket key for copies that are not scoped to a specific event date. */
const NO_DATE_KEY = "no-date";

/** Active assigned-item statuses — the only ones grouped, displayed, or counted. */
export type ActiveAssignedItemStatus = "PENDING" | "APPROVED";

/** A single active copy kept on the group for quick editing (Checkpoint 2). */
export type AssignedItemCopyRef = {
  id: string;
  status: ActiveAssignedItemStatus;
};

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
  } | null;
};

/**
 * One grouped, presentational assigned-item row. The display fields (`quantity`,
 * `detail`, `meta`, `status`) are derived here so the components stay dumb; the
 * count fields + `records` back the summary line and the Checkpoint 2 quick
 * edits.
 */
export type AssignedItem = {
  /** Stable group key (`itemId::eventDateId`) — also the React key. */
  id: string;
  itemId: string;
  eventDateId: string | null;
  icon: string | null;
  color: string | null;
  categoryLabel: string | null;
  /** Leading quantity badge, e.g. "12×" — only present when count > 1. */
  quantity?: string;
  name: string;
  /** Dot-separated meta segments, e.g. ["VOUCHER", "Show Day 2"]. */
  meta: string[];
  /** Right-aligned detail, e.g. "3 pending" — only for partially-approved groups. */
  detail?: string;
  /** Headline tone: `approved` when all active copies are approved, else `pending`. */
  status: "pending" | "approved";
  /** Active copy count (the displayed "assigned" total for this group). */
  count: number;
  approvedCount: number;
  pendingCount: number;
  /** Active copies, newest-first preserved from input order — for quick editing. */
  records: AssignedItemCopyRef[];
};

const isActive = (
  status: DetailItemSource["status"],
): status is ActiveAssignedItemStatus =>
  status === "PENDING" || status === "APPROVED";

/**
 * Headline status for a group: `pending` if any active copy is pending (needs
 * attention), otherwise `approved`. There is no issued/redeemed tone — the real
 * API does not support it.
 */
export const getAttendeeDetailItemStatus = (counts: {
  approvedCount: number;
  pendingCount: number;
}): "pending" | "approved" =>
  counts.pendingCount > 0 ? "pending" : "approved";

type GroupAccumulator = {
  itemId: string;
  eventDateId: string | null;
  eventDateName: string | null;
  eventDateStartsAt: string | null;
  category: string | null;
  color: string | null;
  icon: string | null;
  name: string;
  records: AssignedItemCopyRef[];
  approvedCount: number;
  pendingCount: number;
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

/**
 * Collapses raw assigned-item records into one row per `item + event date`.
 *
 * - Only PENDING/APPROVED copies are grouped; DECLINED/REVOKED are excluded from
 *   display and counts. A group whose copies are all declined/revoked disappears.
 * - Group key is `item.id` + `eventDate.id` (real API exposes no variant/location),
 *   so same-name items with different ids or dates never merge.
 * - Rows are sorted by category, then name, then event-date start.
 */
export const groupAttendeeDetailItems = (
  records: readonly DetailItemSource[],
): AssignedItem[] => {
  const groups = new Map<string, GroupAccumulator>();

  for (const record of records) {
    if (!isActive(record.status)) continue;
    const eventDateId = record.eventDate?.id ?? null;
    const key = `${record.item.id}::${eventDateId ?? NO_DATE_KEY}`;
    let group = groups.get(key);
    if (!group) {
      group = {
        itemId: record.item.id,
        eventDateId,
        eventDateName: record.eventDate?.name ?? null,
        eventDateStartsAt: record.eventDate?.startsAt ?? null,
        category: record.item.category ?? null,
        color: record.item.color ?? null,
        icon: record.item.icon ?? null,
        name: record.item.name,
        records: [],
        approvedCount: 0,
        pendingCount: 0,
      };
      groups.set(key, group);
    }
    group.records.push({ id: record.id, status: record.status });
    if (record.status === "APPROVED") group.approvedCount += 1;
    else group.pendingCount += 1;
  }

  return [...groups.values()]
    .sort(
      (a, b) =>
        compareText(a.category, b.category) ||
        compareText(a.name, b.name) ||
        compareText(a.eventDateStartsAt, b.eventDateStartsAt),
    )
    .map((group): AssignedItem => {
      const count = group.records.length;
      const meta = [group.category, group.eventDateName].filter(
        (segment): segment is string => Boolean(segment),
      );
      const partial = group.pendingCount > 0 && group.approvedCount > 0;
      return {
        id: `${group.itemId}::${group.eventDateId ?? NO_DATE_KEY}`,
        itemId: group.itemId,
        eventDateId: group.eventDateId,
        icon: group.icon,
        color: group.color,
        categoryLabel: group.category,
        name: group.name,
        meta,
        status: getAttendeeDetailItemStatus(group),
        count,
        approvedCount: group.approvedCount,
        pendingCount: group.pendingCount,
        records: group.records,
        ...(count > 1 ? { quantity: `${count}×` } : {}),
        ...(partial ? { detail: `${group.pendingCount} pending` } : {}),
      };
    });
};

/** Active-assigned totals across grouped rows — drives the Items-tab summary line. */
export type AssignedItemsSummary = {
  /** Total active assigned copies (NOT the number of grouped rows). */
  total: number;
  approved: number;
  pending: number;
};

export const summarizeAttendeeDetailItems = (
  items: readonly AssignedItem[],
): AssignedItemsSummary =>
  items.reduce<AssignedItemsSummary>(
    (acc, item) => ({
      total: acc.total + item.count,
      approved: acc.approved + item.approvedCount,
      pending: acc.pending + item.pendingCount,
    }),
    { total: 0, approved: 0, pending: 0 },
  );
