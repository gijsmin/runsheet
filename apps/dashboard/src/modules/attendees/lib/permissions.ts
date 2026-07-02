/**
 * Attendee surface affordances derived once from the viewer's event permission
 * keys. Backend authorization (spec 0029 §Permissions) remains the source of
 * truth; these gate UI convenience only.
 */
export type AttendeePermissions = {
  canView: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canRestore: boolean;
  canApprove: boolean;
  canDecline: boolean;
  canChangeGuestlist: boolean;
  canViewAttendeeRemarks: boolean;
  canManageAttendeeRemarks: boolean;
  canViewRelated: boolean;
  canManageRelated: boolean;
  /** Activity tab needs BOTH event.activity.view AND attendee.activity.view. */
  canViewActivity: boolean;
  /** Assigned-items read requires item.view or item.assign in the backend. */
  canViewAssignedItems: boolean;
  canAssignItems: boolean;
  /** Approve/decline/revoke/restore assigned items — backend `item.approve`. */
  canApproveItems: boolean;
  /** Issue + undo-issue assigned items — backend `item.issue` (0035). */
  canIssueItems: boolean;
  /** Read-only check-in display (`checkin.view`); backend gates `activeCheckIn` too. */
  canViewCheckIn: boolean;
};

/** Builds the attendee affordance set from the viewer's event permission keys. */
export const getAttendeePermissions = (
  permissionKeys: readonly string[],
): AttendeePermissions => ({
  canView: permissionKeys.includes("attendee.view"),
  canCreate: permissionKeys.includes("attendee.create"),
  canUpdate: permissionKeys.includes("attendee.update"),
  canDelete: permissionKeys.includes("attendee.delete"),
  canRestore: permissionKeys.includes("attendee.restore"),
  canApprove: permissionKeys.includes("attendee.approve"),
  canDecline: permissionKeys.includes("attendee.decline"),
  canChangeGuestlist: permissionKeys.includes("attendee.change_guestlist"),
  canViewAttendeeRemarks: permissionKeys.includes("attendee.remarks.view"),
  canManageAttendeeRemarks: permissionKeys.includes("attendee.remarks.manage"),
  canViewRelated: permissionKeys.includes("attendee.related.view"),
  canManageRelated: permissionKeys.includes("attendee.related.manage"),
  canViewActivity:
    permissionKeys.includes("attendee.view") &&
    permissionKeys.includes("event.activity.view") &&
    permissionKeys.includes("attendee.activity.view"),
  canViewAssignedItems:
    permissionKeys.includes("item.view") ||
    permissionKeys.includes("item.assign"),
  canAssignItems: permissionKeys.includes("item.assign"),
  canApproveItems: permissionKeys.includes("item.approve"),
  canIssueItems: permissionKeys.includes("item.issue"),
  canViewCheckIn: permissionKeys.includes("checkin.view"),
});
