import type { QueryResolvers } from "@generated/resolvers";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { getBillingUsageForWorkspace } from "../usage";

export const workspaceBillingUsageResolver: NonNullable<
  QueryResolvers["workspaceBillingUsage"]
> = async (_parent, { workspaceId }, ctx) => {
  await requireWorkspacePermission(ctx, workspaceId, "workspace.billing.view");

  return getBillingUsageForWorkspace({
    repos: ctx.repos,
    workspaceId,
  });
};
