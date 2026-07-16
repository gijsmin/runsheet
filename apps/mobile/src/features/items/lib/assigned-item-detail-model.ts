import { plural } from "@/copy/plural";
import { type ItemGroup, quantityFloor } from "./item-grouping";

const MAX_QUANTITY = 250;

export type AssignedItemDetailModel = {
  assigned: {
    value: number;
    min: number;
    max: number;
    /** False renders the row as a plain value instead of a stepper. */
    interactive: boolean;
  };
  issued: {
    value: number;
    /** Undo floor: only synced issued units can be un-issued. */
    min: number;
    /** Issue ceiling: only approved AND acknowledged units can be issued. */
    max: number;
    interactive: boolean;
  };
  approval: {
    /** Any unit awaiting approval — the Status row renders. */
    visible: boolean;
    /** The operator can act on synced pending units. */
    actionable: boolean;
    /** The primary action is "Approve & issue" rather than approve-only. */
    approveAndIssue: boolean;
  };
  remove: {
    enabled: boolean;
    /** Why removal is blocked — rendered as the caption above the action. */
    reason: string | null;
  };
  /** Explanatory line under the Assignment group, when one applies. */
  assignmentCaption: string | null;
};

/**
 * Everything the assigned-item detail sheet decides, computed once from the
 * group and the operator's permissions. The rules are the quantity planner's,
 * restated for controls: `quantityFloor` bounds the assigned stepper and gates
 * removal (issued units are on someone's wrist; approved units only come back
 * via revoke, which needs `item.approve`), and issuing addresses only
 * server-acknowledged units.
 */
export const assignedItemDetailModel = (
  group: ItemGroup,
  perms: { canAssign: boolean; canApprove: boolean; canIssue: boolean },
  /** False when the catalog no longer offers the item — increases are off. */
  inCatalog: boolean,
): AssignedItemDetailModel => {
  // Shrinking cancels/removes/revokes; growing assigns or reactivates. A
  // viewer with neither permission gets plain values, exactly like the old
  // quantity sheet's entry gate — just enforced per control now.
  const canShrink = perms.canAssign || perms.canApprove;
  const floor = canShrink
    ? quantityFloor(group, perms.canApprove)
    : group.assigned;
  const canGrow =
    inCatalog &&
    (perms.canAssign ||
      (perms.canApprove && group.reactivatableIds.length > 0));
  const assignedCeiling = !canGrow
    ? group.assigned
    : perms.canAssign
      ? MAX_QUANTITY
      : group.assigned + group.reactivatableIds.length;
  const issueCeiling = group.issued + group.issuableIds.length;
  const issueFloor = group.issued - group.issuedIds.length;

  const lockedApproved = Math.max(0, floor - group.issued);
  const removeReason = !canShrink
    ? null
    : group.issued > 0
      ? `${group.issued} ${plural(group.issued, "unit is", "units are")} already issued. Undo issuing before removing this item.`
      : lockedApproved > 0
        ? `${lockedApproved} approved can only be removed by someone who can approve items.`
        : null;

  const remaining = issueCeiling - group.issued;
  const unsyncedApproved =
    group.approved - group.issued - group.issuableIds.length;
  const assignmentCaption =
    perms.canIssue && remaining > 0
      ? `${remaining} remaining to issue · issued can't exceed assigned.`
      : perms.canIssue && unsyncedApproved > 0
        ? "Saved on this device. Issue after it updates online."
        : null;

  return {
    assigned: {
      value: group.assigned,
      min: floor,
      max: assignedCeiling,
      interactive: assignedCeiling > floor,
    },
    issued: {
      value: group.issued,
      min: issueFloor,
      max: issueCeiling,
      interactive: perms.canIssue && issueCeiling > issueFloor,
    },
    approval: {
      visible: group.awaitingApproval > 0,
      actionable: perms.canApprove && group.pendingIds.length > 0,
      approveAndIssue: perms.canIssue,
    },
    remove: {
      enabled: canShrink && group.assigned > 0 && floor === 0,
      reason: removeReason,
    },
    assignmentCaption,
  };
};
