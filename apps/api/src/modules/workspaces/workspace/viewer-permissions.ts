import type { WorkspaceResolvers } from "@generated/resolvers";

/**
 * Resolves the calling viewer's effective workspace permission keys.
 * Returns `[]` when the viewer is unauthenticated or not an active member.
 */
export const workspaceViewerPermissionsResolver: NonNullable<
  WorkspaceResolvers["permissions"]
> = async (parent, _args, ctx) => {
  if (!ctx.user) return [];
  const set = await ctx.loaders.workspacePermissions.load({
    userId: ctx.user.id,
    workspaceId: parent.id,
  });
  return [...set];
};
