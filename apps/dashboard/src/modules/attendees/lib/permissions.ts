import {
  canApproveAttendee,
  canApproveItems,
  canAssignItems,
  canChangeAttendeeGuestlist,
  canCreateAttendee,
  canDeclineAttendee,
  canDeleteAttendee,
  canIssueItems,
  canManageAttendeeRemarks,
  canManageRelated,
  canRestoreAttendee,
  canUpdateAttendee,
  canViewAttendeeActivity,
  canViewAttendeeRemarks,
  canViewAttendees,
  canViewCheckIn,
  canViewEventActivity,
  canViewItems,
  canViewRelated,
} from "@/lib/permissions";

/**
 * Attendee surface affordances derived once from the viewer's event permission
 * keys. Composes the central helpers in `@/lib/permissions` so attendee
 * components never hardcode permission strings. Backend authorization (spec
 * 0029 §Permissions) remains the source of truth; these gate UI convenience
 * only.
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
  canView: canViewAttendees(permissionKeys),
  canCreate: canCreateAttendee(permissionKeys),
  canUpdate: canUpdateAttendee(permissionKeys),
  canDelete: canDeleteAttendee(permissionKeys),
  canRestore: canRestoreAttendee(permissionKeys),
  canApprove: canApproveAttendee(permissionKeys),
  canDecline: canDeclineAttendee(permissionKeys),
  canChangeGuestlist: canChangeAttendeeGuestlist(permissionKeys),
  canViewAttendeeRemarks: canViewAttendeeRemarks(permissionKeys),
  canManageAttendeeRemarks: canManageAttendeeRemarks(permissionKeys),
  canViewRelated: canViewRelated(permissionKeys),
  canManageRelated: canManageRelated(permissionKeys),
  canViewActivity:
    canViewAttendees(permissionKeys) &&
    canViewEventActivity(permissionKeys) &&
    canViewAttendeeActivity(permissionKeys),
  canViewAssignedItems:
    canViewItems(permissionKeys) || canAssignItems(permissionKeys),
  canAssignItems: canAssignItems(permissionKeys),
  canApproveItems: canApproveItems(permissionKeys),
  canIssueItems: canIssueItems(permissionKeys),
  canViewCheckIn: canViewCheckIn(permissionKeys),
});
