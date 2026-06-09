import {
  ASSIGNED_ITEM_STATUS_ORDER,
  NO_EVENT_DATE_KEY,
} from "@/modules/attendees/lib/assigned-items-constants";
import type {
  AssignedItemContextGroup,
  AssignedItemCopy,
  AssignedItemGroupRow,
  AssignedItemGroupStatus,
  AssignedItemStatus,
  AssignedItemVariant,
  DownloadableSummary,
  GroupableAssignedItem,
  IssueSummary,
  StatusSummary,
} from "@/modules/attendees/lib/assigned-items-types";

/** Builds the stable identity for one derived item/date/status variant. */
export const getVariantKey = (input: {
  itemId: string;
  contextId: string | null;
  status: AssignedItemStatus;
  issuedBucket?: "issued" | "unissued" | null | undefined;
}): string => {
  const base = `${input.itemId}::${input.contextId ?? NO_EVENT_DATE_KEY}::${
    input.status
  }`;
  return input.issuedBucket ? `${base}::${input.issuedBucket}` : base;
};

/** Derives a group-level status, using MIXED only when real statuses differ. */
export const getGroupStatus = (
  records: readonly { status: AssignedItemStatus }[],
): AssignedItemGroupStatus => {
  let first: AssignedItemStatus | null = null;
  for (const record of records) {
    first ??= record.status;
    if (record.status !== first) return "MIXED";
  }
  return first ?? "APPROVED";
};

/** Item-first grouping for the attendee Items tab. */
export const groupAssignedItems = (
  items: readonly GroupableAssignedItem[],
): AssignedItemGroupRow[] => {
  const groups = new Map<string, GroupableAssignedItem[]>();

  for (const item of items) {
    if (item.deletedAt) continue;
    const key = item.item.id;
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

    const issuedDataAvailable = copies.some(isIssuedCopy);
    const variants = buildVariants(bucket, issuedDataAvailable);
    const contexts = buildContexts(variants);

    rows.push({
      key,
      item: first.item,
      eventDate:
        contexts.length === 1 ? (contexts[0]?.eventDate ?? null) : null,
      quantity: copies.length,
      totalAssigned: copies.length,
      totalIssued: copies.filter(isIssuedCopy).length,
      issuedDataAvailable,
      contextCount: contexts.length,
      status: getGroupStatus(copies),
      variants,
      contexts,
      copies,
      records: copies,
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

  return rows.sort(compareGroups);
};

/** Validates and plans a safe reduction for one exact variant. */
export const canReduceVariantQuantity = (
  variant: AssignedItemVariant,
  desiredQuantity: number,
):
  | { ok: true; removableRecordIds: string[]; minQuantity: number }
  | { ok: false; minQuantity: number; message: string } => {
  const nextQuantity = Math.max(0, desiredQuantity);
  if (nextQuantity >= variant.quantity) {
    return { ok: true, removableRecordIds: [], minQuantity: variant.issued };
  }
  if (variant.issuedDataAvailable && nextQuantity < variant.issued) {
    const unit = variant.issued === 1 ? "unit is" : "units are";
    return {
      ok: false,
      minQuantity: variant.issued,
      message: `Cannot reduce below ${variant.issued} because ${variant.issued} ${unit} already issued.`,
    };
  }
  const removeCount = variant.quantity - nextQuantity;
  const removable = variant.records
    .filter((record) => !isIssuedCopy(record))
    .sort(compareNewestFirst)
    .slice(0, removeCount)
    .map((record) => record.id);
  return {
    ok: true,
    removableRecordIds: removable,
    minQuantity: variant.issued,
  };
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

const buildVariants = (
  bucket: readonly GroupableAssignedItem[],
  issuedDataAvailable: boolean,
): AssignedItemVariant[] => {
  const groups = new Map<string, GroupableAssignedItem[]>();
  for (const record of bucket) {
    const issuedBucket = issuedDataAvailable
      ? isIssuedCopy(record)
        ? "issued"
        : "unissued"
      : null;
    const key = getVariantKey({
      itemId: record.item.id,
      contextId: record.eventDate?.id ?? null,
      status: record.status,
      issuedBucket,
    });
    const records = groups.get(key);
    if (records) {
      records.push(record);
    } else {
      groups.set(key, [record]);
    }
  }

  return [...groups.entries()]
    .map(([key, records]) => {
      const first = records[0];
      if (!first) return null;
      const copies = records.map(toCopy).sort(compareNewestFirst);
      const earliestCopy = copies[copies.length - 1];
      const issued = copies.filter(isIssuedCopy).length;
      return {
        key,
        itemId: first.item.id,
        contextId: first.eventDate?.id ?? null,
        contextLabel: contextLabelFor(first.eventDate),
        eventDate: first.eventDate,
        status: first.status,
        quantity: copies.length,
        issued,
        issuedDataAvailable,
        editable:
          issued === 0 &&
          (first.status === "APPROVED" || first.status === "PENDING"),
        records: copies,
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
      } satisfies AssignedItemVariant;
    })
    .filter((variant): variant is AssignedItemVariant => variant !== null)
    .sort(compareVariants);
};

const buildContexts = (
  variants: readonly AssignedItemVariant[],
): AssignedItemContextGroup[] => {
  const groups = new Map<string, AssignedItemVariant[]>();
  for (const variant of variants) {
    const key = variant.contextId ?? NO_EVENT_DATE_KEY;
    const existing = groups.get(key);
    if (existing) {
      existing.push(variant);
    } else {
      groups.set(key, [variant]);
    }
  }

  return [...groups.entries()]
    .map(([key, contextVariants]) => {
      const first = contextVariants[0];
      if (!first) return null;
      return {
        key,
        contextId: first.contextId,
        contextLabel: first.contextLabel,
        eventDate: first.eventDate,
        totalAssigned: contextVariants.reduce(
          (sum, variant) => sum + variant.quantity,
          0,
        ),
        totalIssued: contextVariants.reduce(
          (sum, variant) => sum + variant.issued,
          0,
        ),
        variants: [...contextVariants].sort(compareVariants),
      } satisfies AssignedItemContextGroup;
    })
    .filter((context): context is AssignedItemContextGroup => context !== null)
    .sort(compareContexts);
};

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

const isIssuedCopy = (copy: Pick<AssignedItemCopy, "issue">): boolean =>
  Boolean(copy.issue);

const summarizeIssues = (
  copies: readonly AssignedItemCopy[],
): IssueSummary | null => {
  const issued = copies.filter(isIssuedCopy);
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

const contextLabelFor = (
  eventDate: GroupableAssignedItem["eventDate"],
): string => eventDate?.name?.trim() || eventDate?.id || "No date";

const compareGroups = (
  a: AssignedItemGroupRow,
  b: AssignedItemGroupRow,
): number =>
  compareText(a.item.category, b.item.category) ||
  compareText(a.item.name, b.item.name);

const compareContexts = (
  a: AssignedItemContextGroup,
  b: AssignedItemContextGroup,
): number => compareEventDate(a.eventDate, b.eventDate);

const compareVariants = (
  a: AssignedItemVariant,
  b: AssignedItemVariant,
): number =>
  compareEventDate(a.eventDate, b.eventDate) ||
  ASSIGNED_ITEM_STATUS_ORDER.indexOf(a.status) -
    ASSIGNED_ITEM_STATUS_ORDER.indexOf(b.status) ||
  compareText(a.key, b.key);

const compareEventDate = (
  a: GroupableAssignedItem["eventDate"],
  b: GroupableAssignedItem["eventDate"],
): number => {
  if (a && b) {
    return (
      compareIso(a.startsAt, b.startsAt) ||
      compareText(a.name ?? "", b.name ?? "") ||
      compareText(a.id, b.id)
    );
  }
  if (a) return -1;
  if (b) return 1;
  return 0;
};

const compareText = (a: string, b: string): number =>
  a.localeCompare(b, "en", { sensitivity: "base" });

const compareNewestFirst = (a: AssignedItemCopy, b: AssignedItemCopy): number =>
  compareIso(b.createdAt, a.createdAt);

/** ISO-string comparison without `Date.now`; lexical order matches chrono. */
const compareIso = (a: string, b: string): number =>
  a < b ? -1 : a > b ? 1 : 0;
