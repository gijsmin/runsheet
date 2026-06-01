import type { QueryResolvers } from "@generated/resolvers";
import { isApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import {
  assertWorkspaceOwnerSystemRole,
  requireWorkspacePermission,
} from "@/modules/workspaces/members/access";
import { toGraphQLWorkspace } from "../workspace/mapper";

/** Returns a deactivated workspace only when the caller can restore it. */
export const restorableWorkspaceResolver: NonNullable<
  QueryResolvers["restorableWorkspace"]
> = async (_parent, { workspaceId }, ctx) => {
  requireAuth(ctx);
  try {
    const access = await requireWorkspacePermission(
      ctx,
      workspaceId,
      "workspace.restore",
      { allowDeactivated: true },
    );
    assertWorkspaceOwnerSystemRole(access);
  } catch (err) {
    if (isApiError(err) && err.code === "FORBIDDEN") return null;
    throw err;
  }

  const row = await ctx.repos.workspaces.findById(workspaceId);
  if (!row || row.deactivatedAt === null) return null;
  return toGraphQLWorkspace(row);
};
