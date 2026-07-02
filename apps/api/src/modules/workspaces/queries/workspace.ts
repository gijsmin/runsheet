import type { QueryResolvers } from "@generated/resolvers";
import type { Workspace } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import { toGraphQLWorkspace } from "../workspace/mapper";

/** Fetches a workspace by id or slug, returning null for both missing and inaccessible workspaces. */
export const workspaceResolver: NonNullable<
  QueryResolvers["workspace"]
> = async (_parent, args, ctx) => {
  requireAuth(ctx);

  const { id, slug } = args;
  const hasId = id !== undefined && id !== null;
  const hasSlug = slug !== undefined && slug !== null;
  if (!hasId && !hasSlug) {
    throw new ApiError("INVALID_INPUT", "Provide id or slug");
  }
  if (hasId && hasSlug) {
    throw new ApiError("INVALID_INPUT", "Provide only one of id or slug");
  }

  let row: Workspace | null;
  if (id !== undefined && id !== null) {
    row = await ctx.repos.workspaces.findById(id);
  } else {
    if (slug === undefined || slug === null) {
      throw new ApiError("INVALID_INPUT", "Provide id or slug");
    }
    row = await ctx.repos.workspaces.findBySlug(slug);
  }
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

  const membership =
    await ctx.loaders.workspaceMembershipByUserAndWorkspace.load({
      userId: ctx.user.id,
      workspaceId: row.id,
    });
  if (!membership) return null;

  return toGraphQLWorkspace(row);
};
