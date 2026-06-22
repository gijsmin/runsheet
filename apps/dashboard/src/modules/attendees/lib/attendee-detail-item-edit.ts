/**
 * Pure quick-edit planning for the attendee detail page's two-level assigned
 * items. Maps a parent group / one of its date allocations + the viewer's
 * permissions to:
 *   - the assign/remove delta for a single allocation's quantity change, and
 *   - which secondary More-menu actions are available for the parent group.
 *
 * No React, no GraphQL, no mutations: this reuses the existing, tested
 * orchestration (`computeAssignmentDelta`) and eligibility
 * (`eligibleCopyIdsForAction`) so the action hook stays a thin runner. Unit
 * tested directly in `attendee-detail-item-edit.test.ts`.
 */
import {
  type AssignedItemApprovalAction,
  eligibleCopyIdsForAction,
} from "@/modules/attendees/lib/assigned-items-approval";
import {
  type AssignmentDelta,
  type AssignSpec,
  computeAssignmentDelta,
} from "@/modules/attendees/lib/assigned-items-orchestration";
import type {
  AssignedItemCopy,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";
import {
  type AssignedItemAllocation,
  type AssignedItemCopyRef,
  type AssignedItemGroup,
  isAssignedItemCopyIssuable,
  isAssignedItemCopyIssued,
} from "./attendee-detail-items";

/** Permissions that gate the grouped-row quick actions. */
export type ItemEditPermissions = {
  /** `item.assign`: edit allocation quantities + remove group. */
  canManage: boolean;
  /** `item.approve`: approve / decline / revoke. */
  canApprove: boolean;
  /** `item.issue`: issue remaining (0035). */
  canIssue: boolean;
};

/**
 * Lifts active copy refs into the orchestration's `AssignedItemCopy` shape. The
 * copies in one allocation are interchangeable (same item + date + active
 * status), so the synthetic `createdAt` only needs to give the removal selector
 * a stable, insertion-ordered tiebreak — padded so the helper's string compare
 * matches array order. Persisted issuance (`issuedAt`, 0035) maps to the `issue`
 * field the eligibility helper checks, so revoke never targets an issued copy
 * (an issued, handed-out copy stays locked — see `isCopyEligibleForAction`).
 */
const toCopies = (
  records: readonly AssignedItemCopyRef[],
): AssignedItemCopy[] =>
  records.map((record, index) => ({
    ...record,
    createdAt: String(index).padStart(8, "0"),
    issue: record.issuedAt
      ? { issuedAt: record.issuedAt, issuedByName: "" }
      : null,
  }));

/** The assigned-item ids across ALL of a group's allocations that `action` would change. */
export const eligibleIdsForGroupAction = (
  group: Pick<AssignedItemGroup, "allocations">,
  action: AssignedItemApprovalAction,
): string[] =>
  eligibleCopyIdsForAction(
    toCopies(group.allocations.flatMap((allocation) => allocation.records)),
    action,
  );

/** Approved, not-yet-issued copy ids across a group — the "issue remaining" targets (0035). */
export const issuableIdsForGroup = (
  group: Pick<AssignedItemGroup, "allocations">,
): string[] =>
  group.allocations
    .flatMap((allocation) => allocation.records)
    .filter(isAssignedItemCopyIssuable)
    .map((record) => record.id);

/** Issued copy ids across a group — the undo-issue targets (0035). */
export const issuedIdsForGroup = (
  group: Pick<AssignedItemGroup, "allocations">,
): string[] =>
  group.allocations
    .flatMap((allocation) => allocation.records)
    .filter(isAssignedItemCopyIssued)
    .map((record) => record.id);

/** Pending copy ids across a group — the "Approve & issue" approve-first targets (0035). */
export const pendingIdsForGroup = (
  group: Pick<AssignedItemGroup, "allocations">,
): string[] => eligibleIdsForGroupAction(group, "approve");

export type GroupActionAvailability = {
  canApprove: boolean;
  canDecline: boolean;
  canRevoke: boolean;
  canRemove: boolean;
  /** `item.issue` + at least one approved, not-yet-issued copy (0035). */
  canIssueRemaining: boolean;
  /** `item.approve` + `item.issue` + at least one pending copy → approve then issue (0035). */
  canApproveAndIssue: boolean;
  /** True when at least one More-menu action is available — the menu hides otherwise. */
  hasAny: boolean;
};

/**
 * Which secondary/destructive More-menu actions a parent group exposes, from
 * permissions + per-copy eligibility (flattened across allocations). Quantity is
 * NOT here — it is edited directly via the allocation chips, gated by
 * `canManage` in the row.
 */
export const getGroupActionAvailability = (
  group: Pick<AssignedItemGroup, "allocations">,
  perms: ItemEditPermissions,
): GroupActionAvailability => {
  const hasCopies = group.allocations.some(
    (allocation) => allocation.records.length > 0,
  );
  const canRemove = perms.canManage && hasCopies;
  const approvableCount = eligibleIdsForGroupAction(group, "approve").length;
  const canApprove = perms.canApprove && approvableCount > 0;
  const canDecline =
    perms.canApprove && eligibleIdsForGroupAction(group, "decline").length > 0;
  const canRevoke =
    perms.canApprove && eligibleIdsForGroupAction(group, "revoke").length > 0;
  const canIssueRemaining =
    perms.canIssue && issuableIdsForGroup(group).length > 0;
  // "Approve & issue": approve the pending copies, then issue them (0035) — the
  // one-tap fulfilment path, parity with the check-in surface.
  const canApproveAndIssue =
    perms.canApprove && perms.canIssue && approvableCount > 0;
  return {
    canApprove,
    canDecline,
    canRevoke,
    canRemove,
    canIssueRemaining,
    canApproveAndIssue,
    hasAny:
      canApprove ||
      canDecline ||
      canRevoke ||
      canRemove ||
      canIssueRemaining ||
      canApproveAndIssue,
  };
};

/**
 * Plans the assign/remove delta to set ONE allocation's active copy count to
 * `nextCount`. Only that allocation's copies are touched (the delta's
 * item+date and removal ids come solely from this allocation). New copies start
 * APPROVED only when this allocation is already fully approved and the viewer
 * can approve; otherwise PENDING. `nextCount === 0` removes the allocation.
 */
export const planAllocationQuantityChange = (
  itemId: string,
  allocation: Pick<
    AssignedItemAllocation,
    "eventDateId" | "records" | "pendingCount"
  >,
  nextCount: number,
  perms: Pick<ItemEditPermissions, "canApprove">,
): AssignmentDelta => {
  const approveNew = allocation.pendingCount === 0 && perms.canApprove;
  return computeAssignmentDelta({
    current: {
      itemId,
      eventDateId: allocation.eventDateId,
      copies: toCopies(allocation.records),
    },
    desired: {
      itemId,
      eventDateId: allocation.eventDateId,
      quantity: nextCount,
    },
    intent: approveNew ? "saveAndApproveNew" : "save",
    approvalEnabled: true,
  });
};

/** Batched assign/remove plan for a whole expanded row's staged quantity edits. */
export type AllocationsSavePlan = {
  toAssign: AssignSpec[];
  toRemove: { id: string }[];
};

/**
 * Plans the assign/remove work to apply an expanded row's staged per-allocation
 * quantities (`desiredByKey`) in one batch. Only allocations whose desired count
 * differs from the current count contribute, and each contributes only its own
 * copies — so saving Show Day 1 never touches Show Day 2. Allocations absent from
 * the map (or unchanged) are left alone. A desired `0` removes that allocation.
 */
export const planAllocationsSave = (
  group: Pick<AssignedItemGroup, "itemId" | "allocations">,
  desiredByKey: ReadonlyMap<string, number>,
  perms: Pick<ItemEditPermissions, "canApprove">,
): AllocationsSavePlan => {
  const toAssign: AssignSpec[] = [];
  const toRemove: { id: string }[] = [];
  for (const allocation of group.allocations) {
    const desired = desiredByKey.get(allocation.allocationKey);
    if (desired === undefined || desired === allocation.count) continue;
    const delta = planAllocationQuantityChange(
      group.itemId,
      allocation,
      desired,
      perms,
    );
    toAssign.push(...delta.toAssign);
    toRemove.push(...delta.toRemove);
  }
  return { toAssign, toRemove };
};

/**
 * The event dates still addable to a group: the item's valid dates minus the
 * ones already used (existing allocations + any staged draft rows). Items that
 * are not date-specific pass an empty `itemDates`, so nothing is addable and the
 * editor shows no Add date(s) affordance.
 */
export const getAddableEventDates = (
  itemDates: readonly EventDateOption[],
  usedEventDateIds: ReadonlySet<string>,
): EventDateOption[] =>
  itemDates.filter((date) => !usedEventDateIds.has(date.id));

/**
 * A staged "add date" allocation: a zero-count allocation the expanded editor
 * appends to a group so the existing batch planner (`planAllocationsSave`)
 * assigns new copies on that date. Its `allocationKey` matches what the grouper
 * produces after refetch (`itemId::eventDateId`), so the draft collapses into the
 * real allocation once the save persists.
 */
export const buildDraftAllocation = (
  itemId: string,
  date: EventDateOption,
): AssignedItemAllocation => ({
  allocationKey: `${itemId}::${date.id}`,
  eventDateId: date.id,
  eventDateLabel: date.label,
  // Draft placeholder (assigned-items editor) — date metadata fills in after refetch.
  eventDateStartsAt: null,
  eventDateIsShowDay: false,
  count: 0,
  approvedCount: 0,
  pendingCount: 0,
  issuedCount: 0,
  issuableCount: 0,
  records: [],
});
