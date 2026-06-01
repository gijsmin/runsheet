import type { QueryResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { toGraphQLWorkspace } from "../workspace/mapper";

/**
 * Returns the workspace with the given slug if the viewer has `workspace.view`;
 * returns `null` for both missing and inaccessible workspaces so the dashboard
 * cannot distinguish the two cases (no existence leak).
 */
export const workspaceBySlugResolver: NonNullable<
  QueryResolvers["workspaceBySlug"]
> = async (_parent, { slug }, ctx) => {
  requireAuth(ctx);
  const row = await ctx.repos.workspaces.findBySlug(slug);
  if (!row) return null;
  // Defense-in-depth for spec 0015 D8: do not depend on the permission loader's
  // deactivation filter to hide closed workspaces from non-restore surfaces.
  // restorableWorkspace is the only allowed Owner-only path for a deactivated row.
  if (row.deactivatedAt !== null) return null;
  const permissions = await ctx.loaders.workspacePermissions.load({
    userId: ctx.user.id,
    workspaceId: row.id,
  });
  if (!permissions.has("workspace.view")) return null;
  return toGraphQLWorkspace(row);
};
