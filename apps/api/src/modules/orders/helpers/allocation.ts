import type {
  ItemRequestScope,
  OrderRequestCellCount,
  Repositories,
} from "@runsheet/database";
import type { OrderChildCounts } from "./lifecycle";

/**
 * Allocation cell key: one `(item, event_date?, scope)` slot. Shared shape
 * between allocation config rows and request-row counting.
 */
export const allocationCellKey = (cell: {
  itemId: string;
  eventDateId: string | null;
  scope: ItemRequestScope;
}): string => `${cell.itemId}:${cell.eventDateId ?? ""}:${cell.scope}`;

export type AllocationUsage = {
  pending: number;
  approved: number;
  /** Pending + approved — the rows that consume capacity (spec 0032). */
  requested: number;
};

/**
 * Per-cell usage from the grouped request-row counts. Counting rule
 * (spec 0032): live `pending` + `approved` rows consume capacity; declined,
 * revoked, and soft-deleted rows free it.
 */
export const buildAllocationUsage = (
  cells: readonly OrderRequestCellCount[],
): Map<string, AllocationUsage> => {
  const usage = new Map<string, AllocationUsage>();
  for (const cell of cells) {
    if (cell.status !== "pending" && cell.status !== "approved") continue;
    const key = allocationCellKey(cell);
    const entry = usage.get(key) ?? { pending: 0, approved: 0, requested: 0 };
    if (cell.status === "pending") entry.pending += cell.count;
    else entry.approved += cell.count;
    entry.requested = entry.pending + entry.approved;
    usage.set(key, entry);
  }
  return usage;
};

/**
 * Live child counts for one order: attendee rows plus request rows in both
 * scopes. Powers the strict-approve gate, the pending counters, and the
 * derived badges. Runs on the caller's (transaction) repos.
 */
export const getOrderChildCounts = async (
  repos: Repositories,
  orderId: string,
): Promise<OrderChildCounts> => {
  const [attendeeCounts, cells] = await Promise.all([
    repos.attendees.countByOrderAndStatus(orderId),
    repos.assignedItems.countCellsByOrderId(orderId),
  ]);

  const attendeeByStatus = new Map(
    attendeeCounts.map((row) => [row.status, row.count]),
  );
  let pendingAttendeeItems = 0;
  let pendingOrderItems = 0;
  let approvedItems = 0;
  let declinedItems = 0;
  for (const cell of cells) {
    if (cell.status === "pending") {
      if (cell.scope === "attendee") pendingAttendeeItems += cell.count;
      else pendingOrderItems += cell.count;
    } else if (cell.status === "approved") {
      approvedItems += cell.count;
    } else if (cell.status === "declined") {
      declinedItems += cell.count;
    }
  }

  return {
    pendingAttendees: attendeeByStatus.get("pending") ?? 0,
    pendingAttendeeItems,
    pendingOrderItems,
    approvedChildren: (attendeeByStatus.get("approved") ?? 0) + approvedItems,
    declinedChildren: (attendeeByStatus.get("declined") ?? 0) + declinedItems,
  };
};

/**
 * Counted attendee usage toward `max_attendees` (pending + approved live
 * rows; declined and soft-deleted rows free capacity).
 */
export const getAttendeeUsage = async (
  repos: Repositories,
  orderId: string,
): Promise<number> => {
  const counts = await repos.attendees.countByOrderAndStatus(orderId);
  return counts
    .filter((row) => row.status === "pending" || row.status === "approved")
    .reduce((sum, row) => sum + row.count, 0);
};
