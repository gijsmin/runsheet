import type { UpdatesConfig } from "@urql/exchange-graphcache";
import {
  invalidateAttendeeSurface,
  invalidateQueryField,
  invalidateRoleAssignmentSurface,
  invalidateRoleQueries,
  invalidateWorkspaceActivity,
  objectValue,
  stringValue,
} from "@/lib/graphql-cache/invalidation";

export const GRAPHQL_CACHE_UPDATES: UpdatesConfig = {
  Mutation: {
    requestEmailChange(_result, _args, cache) {
      invalidateQueryField(cache, "me");
    },
    cancelEmailChange(_result, _args, cache) {
      invalidateQueryField(cache, "me");
    },
    updateWorkspace(_result, _args, cache) {
      invalidateWorkspaceActivity(cache);
    },
    deactivateWorkspace(_result, _args, cache) {
      invalidateQueryField(cache, "myWorkspaces");
      invalidateQueryField(cache, "workspaceBySlug");
      invalidateQueryField(cache, "restorableWorkspace");
      invalidateWorkspaceActivity(cache);
    },
    restoreWorkspace(_result, _args, cache) {
      invalidateQueryField(cache, "myWorkspaces");
      invalidateQueryField(cache, "workspaceBySlug");
      invalidateQueryField(cache, "restorableWorkspace");
      invalidateWorkspaceActivity(cache);
    },
    setWorkspaceLogo(_result, _args, cache) {
      invalidateWorkspaceActivity(cache);
    },
    inviteWorkspaceMember(_result, args, cache) {
      const input = objectValue(objectValue(args)?.input);
      const roleId = stringValue(input?.roleId);
      invalidateQueryField(cache, "workspaceInvitations");
      invalidateQueryField(cache, "workspaceBilling");
      invalidateQueryField(cache, "workspaceBillingUsage");
      invalidateQueryField(cache, "planDowngradeOverrun");
      invalidateRoleQueries(cache);
      invalidateRoleAssignmentSurface(cache, roleId, ["assignedInvitations"]);
      invalidateWorkspaceActivity(cache);
    },
    revokeWorkspaceInvitation(result, _args, cache) {
      const invitation = objectValue(
        objectValue(result)?.revokeWorkspaceInvitation,
      );
      const roleId = stringValue(objectValue(invitation?.role)?.id);
      invalidateQueryField(cache, "workspaceInvitations");
      invalidateRoleQueries(cache);
      invalidateRoleAssignmentSurface(cache, roleId, ["assignedInvitations"]);
      invalidateWorkspaceActivity(cache);
    },
    removeWorkspaceMember(result, _args, cache) {
      const member = objectValue(objectValue(result)?.removeWorkspaceMember);
      const roleId = stringValue(objectValue(member?.role)?.id);
      invalidateQueryField(cache, "workspaceMembers");
      invalidateQueryField(cache, "workspaceBilling");
      invalidateQueryField(cache, "workspaceBillingUsage");
      invalidateQueryField(cache, "planDowngradeOverrun");
      invalidateRoleQueries(cache);
      invalidateRoleAssignmentSurface(cache, roleId, ["assignedMembers"]);
      invalidateWorkspaceActivity(cache);
    },
    leaveWorkspace(_result, _args, cache) {
      invalidateQueryField(cache, "myWorkspaces");
      invalidateQueryField(cache, "workspaceMembers");
      invalidateQueryField(cache, "workspaceBilling");
      invalidateQueryField(cache, "workspaceBillingUsage");
      invalidateQueryField(cache, "planDowngradeOverrun");
      invalidateWorkspaceActivity(cache);
    },
    updateWorkspaceMemberRole(_result, args, cache) {
      const roleId = stringValue(objectValue(args)?.roleId);
      invalidateQueryField(cache, "roles");
      invalidateQueryField(cache, "workspaceMembers");
      invalidateRoleQueries(cache);
      invalidateRoleAssignmentSurface(cache, roleId, ["assignedMembers"]);
      invalidateWorkspaceActivity(cache);
    },
    createRole(_result, _args, cache) {
      invalidateQueryField(cache, "roles");
      invalidateWorkspaceActivity(cache);
    },
    updateRole(_result, _args, cache) {
      invalidateQueryField(cache, "roles");
      invalidateWorkspaceActivity(cache);
    },
    updateRolePermissions(_result, _args, cache) {
      invalidateQueryField(cache, "roles");
      invalidateWorkspaceActivity(cache);
    },
    deleteRole(_result, _args, cache) {
      invalidateQueryField(cache, "roles");
      invalidateWorkspaceActivity(cache);
    },
    restoreRole(_result, _args, cache) {
      invalidateQueryField(cache, "roles");
      invalidateWorkspaceActivity(cache);
    },
    grantEventMembership(_result, args, cache) {
      const input = objectValue(objectValue(args)?.input);
      const roleId = stringValue(input?.roleId);
      invalidateQueryField(cache, "roles");
      invalidateQueryField(cache, "workspaceMembers");
      invalidateRoleAssignmentSurface(cache, roleId, [
        "assignedEventMemberships",
      ]);
      invalidateWorkspaceActivity(cache);
    },
    revokeEventMembership(_result, _args, cache) {
      invalidateQueryField(cache, "roles");
      invalidateQueryField(cache, "workspaceMembers");
      invalidateRoleQueries(cache);
      invalidateWorkspaceActivity(cache);
    },
    startWorkspaceCheckout(_result, _args, cache) {
      // The backend may create a Stripe customer lazily during checkout session
      // creation; refresh billing state when the user returns.
      invalidateQueryField(cache, "workspaceBilling");
    },
    changeWorkspaceSubscriptionPlan(_result, _args, cache) {
      invalidateQueryField(cache, "workspaceBilling");
      invalidateQueryField(cache, "workspaceBillingUsage");
      invalidateQueryField(cache, "workspaceBillingInvoices");
      invalidateQueryField(cache, "planDowngradeOverrun");
      invalidateWorkspaceActivity(cache);
    },
    openWorkspaceBillingPortal() {
      // Portal opens out-of-app; nothing to invalidate locally.
    },
    cancelWorkspaceSubscription(_result, _args, cache) {
      invalidateQueryField(cache, "workspaceBilling");
      invalidateQueryField(cache, "workspaceBillingUsage");
      invalidateQueryField(cache, "planDowngradeOverrun");
      invalidateWorkspaceActivity(cache);
    },
    reactivateWorkspaceSubscription(_result, _args, cache) {
      invalidateQueryField(cache, "workspaceBilling");
      invalidateQueryField(cache, "workspaceBillingUsage");
      invalidateQueryField(cache, "planDowngradeOverrun");
      invalidateWorkspaceActivity(cache);
    },
    createAttendee(result, _args, cache) {
      invalidateAttendeeSurface(cache, result, "createAttendee");
    },
    updateAttendee(result, _args, cache) {
      invalidateAttendeeSurface(cache, result, "updateAttendee");
    },
    approveAttendee(result, _args, cache) {
      invalidateAttendeeSurface(cache, result, "approveAttendee");
    },
    declineAttendee(result, _args, cache) {
      invalidateAttendeeSurface(cache, result, "declineAttendee");
    },
    changeAttendeeGuestlist(result, _args, cache) {
      invalidateAttendeeSurface(cache, result, "changeAttendeeGuestlist");
    },
    deleteAttendee(result, _args, cache) {
      invalidateAttendeeSurface(cache, result, "deleteAttendee");
    },
    restoreAttendee(result, _args, cache) {
      invalidateAttendeeSurface(cache, result, "restoreAttendee");
    },
    setAttendeeCustomFieldValues(_result, _args, cache) {
      // The mutation returns the full attendee, so graphcache replaces the
      // entity (drawer + header update on their own). A value edit does not
      // change list membership or the display number, so the list /
      // attendeeByDisplayNumber queries need no invalidation — only activity
      // (which is paused unless the Activity tab is open).
      invalidateQueryField(cache, "attendeeActivity");
    },
    createAttendeeRemark(result, _args, cache) {
      invalidateAttendeeSurface(cache, result, "createAttendeeRemark");
    },
    updateAttendeeRemark(result, _args, cache) {
      invalidateAttendeeSurface(cache, result, "updateAttendeeRemark");
    },
    deleteAttendeeRemark(result, _args, cache) {
      invalidateAttendeeSurface(cache, result, "deleteAttendeeRemark");
    },
    addRelatedAttendee(result, _args, cache) {
      invalidateAttendeeSurface(cache, result, "addRelatedAttendee");
    },
    removeRelatedAttendee(result, _args, cache) {
      invalidateAttendeeSurface(cache, result, "removeRelatedAttendee");
    },
    assignItem(result, _args, cache) {
      invalidateAttendeeSurface(cache, result, "assignItem");
    },
    removeAssignedItem(result, _args, cache) {
      invalidateAttendeeSurface(cache, result, "removeAssignedItem");
    },
  },
};
