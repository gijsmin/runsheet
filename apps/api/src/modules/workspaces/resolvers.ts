import type {
  MutationResolvers,
  QueryResolvers,
  Resolvers,
} from "@generated/resolvers";
import {
  workspaceInvitationEventGrantFieldResolvers,
  workspaceInvitationFieldResolvers,
} from "./invitations/fields";
import { workspaceMemberFieldResolvers } from "./members/fields";
import { workspaceMembershipFieldResolvers } from "./memberships/fields";
import { createRoleResolver } from "./mutations/create-role";
import { createWorkspaceResolver } from "./mutations/create-workspace";
import { deactivateWorkspaceResolver } from "./mutations/deactivate-workspace";
import { deleteRoleResolver } from "./mutations/delete-role";
import { inviteWorkspaceMemberResolver } from "./mutations/invite-workspace-member";
import { leaveWorkspaceResolver } from "./mutations/leave-workspace";
import { removeWorkspaceMemberResolver } from "./mutations/remove-workspace-member";
import { restoreRoleResolver } from "./mutations/restore-role";
import { restoreWorkspaceResolver } from "./mutations/restore-workspace";
import { revokeWorkspaceInvitationResolver } from "./mutations/revoke-workspace-invitation";
import { transferWorkspaceOwnershipResolver } from "./mutations/transfer-workspace-ownership";
import { updateRoleResolver } from "./mutations/update-role";
import { updateRolePermissionsResolver } from "./mutations/update-role-permissions";
import { updateWorkspaceResolver } from "./mutations/update-workspace";
import { updateWorkspaceMemberResolver } from "./mutations/update-workspace-member";
import { updateWorkspaceMemberRoleResolver } from "./mutations/update-workspace-member-role";
import { myWorkspacesResolver } from "./queries/my-workspaces";
import { permissionCatalogResolver } from "./queries/permission-catalog";
import { restorableWorkspaceResolver } from "./queries/restorable-workspace";
import { roleResolver } from "./queries/role";
import { rolesResolver } from "./queries/roles";
import { workspaceResolver } from "./queries/workspace";
import { workspaceBySlugResolver } from "./queries/workspace-by-slug";
import { workspaceInvitationsResolver } from "./queries/workspace-invitations";
import { workspaceMemberResolver } from "./queries/workspace-member";
import { workspaceMembersResolver } from "./queries/workspace-members";
import { roleFieldResolvers } from "./roles/fields";
import { workspaceFieldResolvers } from "./workspace/fields";

type WorkspaceQueryKey =
  | "myWorkspaces"
  | "workspace"
  | "workspaceBySlug"
  | "restorableWorkspace"
  | "workspaceMember"
  | "workspaceMembers"
  | "workspaceInvitations"
  | "role"
  | "roles"
  | "permissionCatalog";

type WorkspaceMutationKey =
  | "createWorkspace"
  | "updateWorkspace"
  | "deactivateWorkspace"
  | "restoreWorkspace"
  | "createRole"
  | "updateRole"
  | "deleteRole"
  | "restoreRole"
  | "updateRolePermissions"
  | "inviteWorkspaceMember"
  | "revokeWorkspaceInvitation"
  | "updateWorkspaceMemberRole"
  | "updateWorkspaceMember"
  | "removeWorkspaceMember"
  | "leaveWorkspace"
  | "transferWorkspaceOwnership";

type WorkspaceTypeKey =
  | "Workspace"
  | "Role"
  | "WorkspaceMember"
  | "WorkspaceMembership"
  | "WorkspaceInvitation"
  | "WorkspaceInvitationEventGrant";

export const workspaceQueryResolvers = {
  myWorkspaces: myWorkspacesResolver,
  workspace: workspaceResolver,
  workspaceBySlug: workspaceBySlugResolver,
  restorableWorkspace: restorableWorkspaceResolver,
  workspaceMember: workspaceMemberResolver,
  workspaceMembers: workspaceMembersResolver,
  workspaceInvitations: workspaceInvitationsResolver,
  role: roleResolver,
  roles: rolesResolver,
  permissionCatalog: permissionCatalogResolver,
} satisfies Pick<QueryResolvers, WorkspaceQueryKey>;

export const workspaceMutationResolvers = {
  createWorkspace: createWorkspaceResolver,
  updateWorkspace: updateWorkspaceResolver,
  deactivateWorkspace: deactivateWorkspaceResolver,
  restoreWorkspace: restoreWorkspaceResolver,
  createRole: createRoleResolver,
  updateRole: updateRoleResolver,
  deleteRole: deleteRoleResolver,
  restoreRole: restoreRoleResolver,
  updateRolePermissions: updateRolePermissionsResolver,
  inviteWorkspaceMember: inviteWorkspaceMemberResolver,
  revokeWorkspaceInvitation: revokeWorkspaceInvitationResolver,
  updateWorkspaceMemberRole: updateWorkspaceMemberRoleResolver,
  updateWorkspaceMember: updateWorkspaceMemberResolver,
  removeWorkspaceMember: removeWorkspaceMemberResolver,
  leaveWorkspace: leaveWorkspaceResolver,
  transferWorkspaceOwnership: transferWorkspaceOwnershipResolver,
} satisfies Pick<MutationResolvers, WorkspaceMutationKey>;

export const workspaceTypeResolvers = {
  Workspace: workspaceFieldResolvers,
  Role: roleFieldResolvers,
  WorkspaceMember: workspaceMemberFieldResolvers,
  WorkspaceMembership: workspaceMembershipFieldResolvers,
  WorkspaceInvitation: workspaceInvitationFieldResolvers,
  WorkspaceInvitationEventGrant: workspaceInvitationEventGrantFieldResolvers,
} satisfies Pick<Resolvers, WorkspaceTypeKey>;
