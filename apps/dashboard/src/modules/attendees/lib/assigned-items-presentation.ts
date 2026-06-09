/**
 * Frontend-only presentation helpers for the grouped attendee Items tab. Pure
 * (no React / GraphQL) so they can be unit-tested directly and shared by the
 * collapsed row, allocation chips, and the inline allocation editor.
 *
 * Issued / fulfilment derivations only ever read the **mock-only** issue data
 * (capability-gated upstream); in production every row reports zero issued.
 */
import { NO_EVENT_DATE_KEY } from "@/modules/attendees/lib/assigned-items-constants";
import { getGroupStatus } from "@/modules/attendees/lib/assigned-items-grouping";
import {
  type AssignSpec,
  computeAssignmentDelta,
} from "@/modules/attendees/lib/assigned-items-orchestration";
import type {
  AssignedItemContextGroup,
  AssignedItemCopy,
  AssignedItemEventDate,
  AssignedItemGroupRow,
  AssignedItemGroupStatus,
  AssignedItemsCapabilities,
} from "@/modules/attendees/lib/assigned-items-types";
import { formatEventDate } from "@/modules/events/lib/event-display";

const isIssued = (copy: AssignedItemCopy): boolean => Boolean(copy.issue);

/** Flattens a context's per-status variants back into raw copies. */
const contextCopies = (context: AssignedItemContextGroup): AssignedItemCopy[] =>
  context.variants.flatMap((variant) => variant.records);

/**
 * Compact date label for a context's chip / editor row ("Sat Jun 20", a named
 * date like "Weekend", …). Returns `null` for the not-date-specific context so
 * callers never render a fake "Event-wide" / "Global" chip.
 */
export const getAllocationChipLabel = (
  context: Pick<AssignedItemContextGroup, "eventDate">,
  timezone: string,
): string | null => {
  const eventDate: AssignedItemEventDate = context.eventDate;
  if (!eventDate) return null;
  const named = eventDate.name?.trim();
  if (named) return named;
  return formatEventDate(new Date(eventDate.startsAt), timezone);
};

/** One collapsed-row allocation chip ("{count}× {dateLabel}", optional pending). */
export type AllocationChip = {
  contextId: string;
  dateLabel: string;
  count: number;
  /** True when the whole date is pending review (drives the "· pending" suffix). */
  pending: boolean;
};

/**
 * First `max` date chips for the collapsed row, plus the `+N more` overflow
 * count. Only date-specific contexts produce chips; the not-date-specific
 * context is omitted entirely (no fake allocation label).
 */
export const getCollapsedChips = (
  row: AssignedItemGroupRow,
  timezone: string,
  options?: { max?: number | undefined },
): { chips: AllocationChip[]; moreCount: number } => {
  const max = options?.max ?? 3;
  const dated = row.contexts.filter((context) => context.contextId !== null);
  const chips = dated.slice(0, max).map((context) => ({
    contextId: context.contextId as string,
    dateLabel:
      getAllocationChipLabel(context, timezone) ?? context.contextLabel,
    count: context.totalAssigned,
    pending: getGroupStatus(contextCopies(context)) === "PENDING",
  }));
  return { chips, moreCount: Math.max(0, dated.length - chips.length) };
};

/** One editable allocation row in the expanded editor (one per date context). */
export type ExpandedAllocationRow = {
  /** Stable local-edit key: the context id, or {@link NO_EVENT_DATE_KEY}. */
  contextKey: string;
  contextId: string | null;
  isDateSpecific: boolean;
  /** Date label, or `null` for the not-date-specific row (shown as "Quantity"). */
  dateLabel: string | null;
  /** Event-date start (ISO) for chronological ordering; null for non-date. */
  startsAt: string | null;
  /** Context-derived status (MIXED when copies differ). */
  status: AssignedItemGroupStatus;
  /** True when any copy on this date is pending review. */
  hasPending: boolean;
  quantity: number;
  issued: number;
  issuedDataAvailable: boolean;
  /** Fully issued → read-only (no stepper). */
  locked: boolean;
  /** Editable ignoring permission (caller ANDs with canManage). */
  editable: boolean;
  records: AssignedItemCopy[];
};

/**
 * Operational priority bucket: pending review → not issued → partially issued
 * → fully issued. Lower sorts first.
 */
const allocationRank = (row: ExpandedAllocationRow): number => {
  if (row.hasPending) return 0;
  if (row.issued === 0) return 1;
  if (row.issued < row.quantity) return 2;
  return 3;
};

const compareStartsAt = (
  a: ExpandedAllocationRow,
  b: ExpandedAllocationRow,
): number => {
  if (a.startsAt && b.startsAt) {
    return a.startsAt < b.startsAt ? -1 : a.startsAt > b.startsAt ? 1 : 0;
  }
  if (a.startsAt) return -1;
  if (b.startsAt) return 1;
  return 0;
};

/**
 * Editor rows for one group, sorted by **operational priority** (pending → not
 * issued → partially issued → fully issued), then by date ascending within each
 * bucket. When `issuingEnabled` is false (production), issued/locked are
 * neutralized so no rows lock and no issued affordances appear — matching the
 * production gate even if the data carries mock issue info.
 */
export const getExpandedAllocationRows = (
  row: AssignedItemGroupRow,
  timezone: string,
  options?: { issuingEnabled?: boolean | undefined },
): ExpandedAllocationRow[] => {
  const issuingEnabled = options?.issuingEnabled ?? true;
  const rows = row.contexts.map((context): ExpandedAllocationRow => {
    const records = contextCopies(context);
    const quantity = context.totalAssigned;
    const issued = issuingEnabled ? context.totalIssued : 0;
    const status = getGroupStatus(records);
    const locked = issued > 0 && issued >= quantity;
    return {
      contextKey: context.contextId ?? NO_EVENT_DATE_KEY,
      contextId: context.contextId,
      isDateSpecific: context.contextId !== null,
      dateLabel: getAllocationChipLabel(context, timezone),
      startsAt: context.eventDate?.startsAt ?? null,
      status,
      hasPending: records.some((copy) => copy.status === "PENDING"),
      quantity,
      issued,
      issuedDataAvailable: issuingEnabled && row.issuedDataAvailable,
      locked,
      editable: !locked && status !== "DECLINED" && status !== "REVOKED",
      records,
    };
  });
  return rows.sort(
    (a, b) => allocationRank(a) - allocationRank(b) || compareStartsAt(a, b),
  );
};

/** Right-rail status display for a collapsed group row. */
export type GroupStatusDisplay =
  | { kind: "single"; status: AssignedItemGroupStatus }
  | { kind: "pendingReview"; pending: number; approved: number }
  | { kind: "mixed" };

/**
 * Group status label model:
 * - one status present → that status ("Approved" / "Pending review" / …);
 * - approved + pending only → "{n} pending review" with an
 *   "{approved} approved · {pending} pending" sub-line;
 * - any other multi-status mix → "Mixed status".
 */
export const getGroupStatusDisplay = (
  row: AssignedItemGroupRow,
): GroupStatusDisplay => {
  const { byStatus } = row.statusSummary;
  const present = (
    ["PENDING", "APPROVED", "DECLINED", "REVOKED"] as const
  ).filter((status) => byStatus[status] > 0);
  if (present.length <= 1) {
    return { kind: "single", status: present[0] ?? "APPROVED" };
  }
  if (present.length === 2 && byStatus.PENDING > 0 && byStatus.APPROVED > 0) {
    return {
      kind: "pendingReview",
      pending: byStatus.PENDING,
      approved: byStatus.APPROVED,
    };
  }
  return { kind: "mixed" };
};

/** Issued fulfilment summary for the collapsed row; `null` when issuing is off. */
export type IssuedSummaryDisplay =
  | { kind: "all" }
  | { kind: "partial"; issued: number; total: number }
  | { kind: "none" };

export const getIssuedSummaryLabel = (
  row: AssignedItemGroupRow,
  capabilities: AssignedItemsCapabilities,
): IssuedSummaryDisplay | null => {
  // Issuing is a global capability: when it is on, even all-unissued groups
  // report "Not issued"; when off (production) the summary is hidden entirely.
  if (!capabilities.issuingEnabled) return null;
  const issued = row.totalIssued;
  const total = row.totalAssigned;
  if (issued <= 0) return { kind: "none" };
  if (issued >= total) return { kind: "all" };
  return { kind: "partial", issued, total };
};

/** Minimal shape needed to validate / plan a quantity reduction. */
type ReducibleAllocation = {
  quantity: number;
  issued: number;
  issuedDataAvailable: boolean;
  records: readonly AssignedItemCopy[];
};

/**
 * Validates a per-date quantity reduction and selects the copies to remove
 * (newest-unissued-first). Reducing below the issued count is blocked — the
 * caller surfaces the guard error and disables save.
 */
export const canReduceAllocationQuantity = (
  allocation: ReducibleAllocation,
  desiredQuantity: number,
):
  | { ok: true; removableRecordIds: string[]; minQuantity: number }
  | { ok: false; minQuantity: number } => {
  const next = Math.max(0, desiredQuantity);
  const minQuantity = allocation.issuedDataAvailable ? allocation.issued : 0;
  if (next >= allocation.quantity) {
    return { ok: true, removableRecordIds: [], minQuantity };
  }
  if (allocation.issuedDataAvailable && next < allocation.issued) {
    return { ok: false, minQuantity: allocation.issued };
  }
  const removeCount = allocation.quantity - next;
  const removableRecordIds = [...allocation.records]
    .filter((record) => !isIssued(record))
    .sort((a, b) =>
      a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0,
    )
    .slice(0, removeCount)
    .map((record) => record.id);
  return { ok: true, removableRecordIds, minQuantity };
};

/** Aggregated assign/remove specs for a multi-date allocation save. */
export type AllocationSavePlan = {
  toAssign: AssignSpec[];
  toRemove: { id: string }[];
  addedCount: number;
  removedCount: number;
};

/**
 * Plans one group save from the editor's desired per-context quantities by
 * running {@link computeAssignmentDelta} per changed context and concatenating
 * the instructions. Contexts whose quantity is unchanged are skipped. The UI
 * runs the result through the real `assignItem` / `removeAssignedItem`
 * mutations as one operation.
 */
export const planAllocationSave = (
  row: AssignedItemGroupRow,
  desiredByContextKey: ReadonlyMap<string, number>,
  options: { approvalEnabled: boolean },
): AllocationSavePlan => {
  const plan: AllocationSavePlan = {
    toAssign: [],
    toRemove: [],
    addedCount: 0,
    removedCount: 0,
  };
  for (const context of row.contexts) {
    const key = context.contextId ?? NO_EVENT_DATE_KEY;
    const copies = contextCopies(context);
    const desired = desiredByContextKey.get(key) ?? copies.length;
    if (desired === copies.length) continue;
    const delta = computeAssignmentDelta({
      current: { itemId: row.item.id, eventDateId: context.contextId, copies },
      desired: {
        itemId: row.item.id,
        eventDateId: context.contextId,
        quantity: desired,
      },
      intent: "save",
      approvalEnabled: options.approvalEnabled,
    });
    plan.toAssign.push(...delta.toAssign);
    plan.toRemove.push(...delta.toRemove);
    plan.addedCount += delta.addedCount;
    plan.removedCount += delta.removedCount;
  }
  return plan;
};

/**
 * Issued / removable split for the Remove-all dialog copy and to disable the
 * action when nothing is removable. Issued copies are protected.
 */
export const getRemovableCounts = (
  row: AssignedItemGroupRow,
): { removable: number; issued: number; total: number } => {
  const total = row.records.length;
  const issued = row.records.filter(isIssued).length;
  return { removable: total - issued, issued, total };
};

/** Ids of the removable (unissued) copies — what Remove all / Remove unissued delete. */
export const removableCopyIds = (row: AssignedItemGroupRow): string[] =>
  row.records.filter((copy) => !isIssued(copy)).map((copy) => copy.id);
