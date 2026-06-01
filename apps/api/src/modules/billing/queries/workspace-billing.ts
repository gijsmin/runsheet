import type { QueryResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { toWorkspaceBillingGraphQL } from "../mapper";

export const workspaceBillingResolver: NonNullable<
  QueryResolvers["workspaceBilling"]
> = async (_parent, { workspaceId }, ctx) => {
  await requireWorkspacePermission(ctx, workspaceId, "workspace.billing.view");

  const row = await ctx.repos.workspaceBilling.findByWorkspaceId(workspaceId);
  if (!row) {
    throw new ApiError(
      "INTERNAL_SERVER_ERROR",
      "Workspace billing row is missing",
    );
  }

  return toWorkspaceBillingGraphQL(row);
};
