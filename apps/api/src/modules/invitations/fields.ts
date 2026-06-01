import type { WorkspaceInvitationPreviewResolvers } from "@generated/resolvers";
import type { User as DbUser, Workspace } from "@runsheet/database";
import { loadRequired } from "@/core/graphql/loaders/required";
import { toGraphQLRole } from "@/modules/workspaces/roles/mapper";

const toInvitationWorkspace = (row: Workspace) => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
});

const toInvitationUser = (row: DbUser) => ({
  id: row.id,
  firstName: row.firstName,
  lastName: row.lastName,
});

/**
 * Field resolvers for `WorkspaceInvitationPreview`. Nested types are narrow
 * (`InvitationWorkspace`, `InvitationUser`) so token-only callers cannot
 * query inviter email, viewer permissions, or admin-only fields.
 */
export const workspaceInvitationPreviewFieldResolvers: WorkspaceInvitationPreviewResolvers =
  {
    workspace: (parent, _args, ctx) =>
      loadRequired(
        ctx.loaders.workspaceById.load(parent.workspaceId),
        "Workspace could not be resolved",
      ).then(toInvitationWorkspace),
    role: (parent, _args, ctx) =>
      loadRequired(
        ctx.loaders.roleById.load(parent.roleId),
        "Invitation role could not be resolved",
      ).then((row) =>
        toGraphQLRole(row, { workspaceContextId: parent.workspaceId }),
      ),
    invitedBy: (parent, _args, ctx) =>
      loadRequired(
        ctx.loaders.userById.load(parent.invitedByUserId),
        "Inviting user could not be resolved",
      ).then(toInvitationUser),
  };
