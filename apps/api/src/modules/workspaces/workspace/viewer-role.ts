import type { WorkspaceResolvers } from "@generated/resolvers";
import { toGraphQLRole } from "../roles/mapper";

/**
 * Resolves the calling viewer's role in the workspace, or null when the
 * viewer is unauthenticated or has no active membership.
 */
export const workspaceViewerRoleResolver: NonNullable<
  WorkspaceResolvers["role"]
> = async (parent, _args, ctx) => {
  if (!ctx.user) return null;
  const membership =
    await ctx.loaders.workspaceMembershipByUserAndWorkspace.load({
      userId: ctx.user.id,
      workspaceId: parent.id,
    });
  if (!membership) return null;
  const role = await ctx.loaders.roleById.load(membership.roleId);
  return role ? toGraphQLRole(role, { workspaceContextId: parent.id }) : null;
};
