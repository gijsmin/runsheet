import {
  ASSIGNED_ITEM_STATUS_ORDER,
  NO_EVENT_DATE_KEY,
} from "@/modules/attendees/lib/assigned-items-constants";
import type {
  AssignedItemCopy,
  AssignedItemGroupRow,
  AssignedItemStatus,
  DownloadableSummary,
  GroupableAssignedItem,
  IssueSummary,
  StatusSummary,
} from "@/modules/attendees/lib/assigned-items-types";

/**
 * Flat grouping for the Items tab: one row per unique `item × eventDate`.
 *
 * Final simplified direction (the item-first / per-status grouping was tried
 * and rejected):
 * - Group key is `itemId` + `eventDateId` only; `eventDateId` null/undefined is
 *   its own bucket. The same item on different dates stays as separate rows.
 * - Status is NOT part of the key; a row summarizes its copies' statuses.
 * - Soft-deleted copies are excluded.
 *
 * Rows are returned in a stable order (item name, then date start) and each
 * row's copies are ordered newest-first so quantity edits can remove the
 * newest removable copy first.
 */
export const groupAssignedItems = (
  items: readonly GroupableAssignedItem[],
): AssignedItemGroupRow[] => {
  const groups = new Map<string, GroupableAssignedItem[]>();

  for (const item of items) {
    if (item.deletedAt) continue;
    const dateKey = item.eventDate?.id ?? NO_EVENT_DATE_KEY;
    const key = `${item.item.id}::${dateKey}`;
    const bucket = groups.get(key);
    if (bucket) {
      bucket.push(item);
    } else {
      groups.set(key, [item]);
    }
  }

  const rows: AssignedItemGroupRow[] = [];
  for (const [key, bucket] of groups) {
    const copies = bucket
      .map(toCopy)
      .sort((a, b) => compareIso(b.createdAt, a.createdAt));
    const first = bucket[0];
    if (!first) continue;

    // Copies are sorted newest-first, so the earliest (matching the displayed
    // assigned date) is the last one; its assigner names the group.
    const earliestCopy = copies[copies.length - 1];

    rows.push({
      key,
      item: first.item,
      eventDate: first.eventDate,
      quantity: copies.length,
      copies,
      statusSummary: summarizeStatuses(copies),
      issueSummary: summarizeIssues(copies),
      downloadableSummary: summarizeDownloadable(copies),
      assignedByName: earliestCopy?.assignedByName ?? null,
      createdAt: copies.reduce(
        (min, copy) =>
          compareIso(copy.createdAt, min) < 0 ? copy.createdAt : min,
        copies[0]?.createdAt ?? first.createdAt,
      ),
      updatedAt: copies.reduce(
        (max, copy) => {
          const stamp = copy.updatedAt ?? copy.createdAt;
          return compareIso(stamp, max) > 0 ? stamp : max;
        },
        copies[0]?.updatedAt ?? copies[0]?.createdAt ?? first.createdAt,
      ),
    });
  }

  // Preserve first-seen (assignment / sort) order; the Map keeps insertion
  // order, so callers control ordering by how they pass items in.
  return rows;
};

const toCopy = (item: GroupableAssignedItem): AssignedItemCopy => ({
  id: item.id,
  status: item.status,
  createdAt: item.createdAt,
  updatedAt: item.updatedAt ?? null,
  assignedByName: item.assignedByName ?? null,
  deletedAt: item.deletedAt ?? null,
  issue: item.issue ?? null,
  downloadable: item.downloadable ?? null,
});

const summarizeStatuses = (
  copies: readonly AssignedItemCopy[],
): StatusSummary => {
  const byStatus: Record<AssignedItemStatus, number> = {
    PENDING: 0,
    APPROVED: 0,
    DECLINED: 0,
    REVOKED: 0,
  };
  for (const copy of copies) byStatus[copy.status] += 1;

  let dominant: AssignedItemStatus = "APPROVED";
  let dominantCount = -1;
  let distinct = 0;
  for (const status of ASSIGNED_ITEM_STATUS_ORDER) {
    const count = byStatus[status];
    if (count > 0) distinct += 1;
    if (count > dominantCount) {
      dominant = status;
      dominantCount = count;
    }
  }

  return { total: copies.length, byStatus, dominant, mixed: distinct > 1 };
};

const summarizeIssues = (
  copies: readonly AssignedItemCopy[],
): IssueSummary | null => {
  const issued = copies.filter((copy) => copy.issue);
  if (issued.length === 0) return null;
  const latest = issued.reduce<AssignedItemCopy | null>((acc, copy) => {
    if (!acc?.issue || !copy.issue) return copy;
    return compareIso(copy.issue.issuedAt, acc.issue.issuedAt) > 0 ? copy : acc;
  }, null);
  return {
    issuedCount: issued.length,
    total: copies.length,
    latest: latest?.issue ?? null,
  };
};

const summarizeDownloadable = (
  copies: readonly AssignedItemCopy[],
): DownloadableSummary | null => {
  const downloadable = copies.filter((copy) => copy.downloadable);
  if (downloadable.length === 0) return null;
  return {
    availableCount: downloadable.filter((copy) => copy.downloadable?.available)
      .length,
    total: copies.length,
  };
};

/** ISO-string comparison without `Date.now`; lexical order matches chrono. */
const compareIso = (a: string, b: string): number =>
  a < b ? -1 : a > b ? 1 : 0;
