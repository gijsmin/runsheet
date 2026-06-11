/**
 * Pure quick-edit planning for the attendee detail page's grouped assigned
 * items. Maps a grouped row + the viewer's permissions to:
 *   - which More-menu actions are available (and whether any are), and
 *   - the assign/remove delta for a quantity change.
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
  computeAssignmentDelta,
} from "@/modules/attendees/lib/assigned-items-orchestration";
import type { AssignedItemCopy } from "@/modules/attendees/lib/assigned-items-types";
import type {
  AssignedItem,
  AssignedItemCopyRef,
} from "./attendee-detail-items";

/** Permissions that gate the grouped-row quick actions. */
export type ItemEditPermissions = {
  /** `item.assign`: edit quantity + remove group. */
  canManage: boolean;
  /** `item.approve`: approve / decline / revoke. */
  canApprove: boolean;
};

/**
 * Lifts the grouped row's active copy refs into the orchestration's
 * `AssignedItemCopy` shape. The copies in one group are interchangeable (same
 * item + date + active status), so the synthetic `createdAt` only needs to give
 * the removal selector a stable, insertion-ordered tiebreak — padded so the
 * helper's string compare matches array order.
 */
const toCopies = (
  records: readonly AssignedItemCopyRef[],
): AssignedItemCopy[] =>
  records.map((record, index) => ({
    ...record,
    createdAt: String(index).padStart(8, "0"),
  }));

/** The assigned-item ids in a grouped row that `action` would change (may be empty). */
export const eligibleIdsForGroupAction = (
  group: Pick<AssignedItem, "records">,
  action: AssignedItemApprovalAction,
): string[] => eligibleCopyIdsForAction(toCopies(group.records), action);

export type GroupActionAvailability = {
  canEditQuantity: boolean;
  canRemove: boolean;
  canApprove: boolean;
  canDecline: boolean;
  canRevoke: boolean;
  /** True when at least one action is available — the More menu hides otherwise. */
  hasAny: boolean;
};

/**
 * Which quick actions a grouped row exposes, from permissions + per-copy
 * eligibility. Approve/Decline/Revoke only count when there is an eligible copy,
 * so an action never shows when it would be a no-op.
 */
export const getGroupActionAvailability = (
  group: Pick<AssignedItem, "records">,
  perms: ItemEditPermissions,
): GroupActionAvailability => {
  const hasCopies = group.records.length > 0;
  const canEditQuantity = perms.canManage && hasCopies;
  const canRemove = perms.canManage && hasCopies;
  const canApprove =
    perms.canApprove && eligibleIdsForGroupAction(group, "approve").length > 0;
  const canDecline =
    perms.canApprove && eligibleIdsForGroupAction(group, "decline").length > 0;
  const canRevoke =
    perms.canApprove && eligibleIdsForGroupAction(group, "revoke").length > 0;
  return {
    canEditQuantity,
    canRemove,
    canApprove,
    canDecline,
    canRevoke,
    hasAny:
      canEditQuantity || canRemove || canApprove || canDecline || canRevoke,
  };
};

/**
 * Plans the assign/remove delta to set a group's active copy count to
 * `nextCount`. Quantity is not a backend field — the delta adds or removes
 * individual copies. New copies start APPROVED only when the group is already
 * fully approved and the viewer can approve (so adding to an approved group does
 * not silently make it pending); otherwise they start PENDING.
 */
export const planGroupQuantityChange = (
  group: Pick<
    AssignedItem,
    "itemId" | "eventDateId" | "records" | "pendingCount"
  >,
  nextCount: number,
  perms: Pick<ItemEditPermissions, "canApprove">,
): AssignmentDelta => {
  const approveNew = group.pendingCount === 0 && perms.canApprove;
  return computeAssignmentDelta({
    current: {
      itemId: group.itemId,
      eventDateId: group.eventDateId,
      copies: toCopies(group.records),
    },
    desired: {
      itemId: group.itemId,
      eventDateId: group.eventDateId,
      quantity: nextCount,
    },
    intent: approveNew ? "saveAndApproveNew" : "save",
    approvalEnabled: true,
  });
};
