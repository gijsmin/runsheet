import type { QueryResolvers } from "@generated/resolvers";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { planDowngradeOverrun } from "../entitlements";
import { fromGraphQLPlanKey, toGraphQLPlanKey } from "../mapper";

export const planDowngradeOverrunResolver: NonNullable<
  QueryResolvers["planDowngradeOverrun"]
> = async (_parent, { workspaceId, targetPlanKey }, ctx) => {
  await requireWorkspacePermission(
    ctx,
    workspaceId,
    "workspace.billing.change_plan",
  );

  const result = await planDowngradeOverrun(
    ctx.repos,
    workspaceId,
    fromGraphQLPlanKey(targetPlanKey),
  );

  return {
    workspaceId: result.workspaceId,
    targetPlanKey: toGraphQLPlanKey(result.targetPlanKey),
    violations: result.violations.map((violation) => ({
      resource: violation.resource,
      current: violation.current,
      targetLimit: violation.limit,
    })),
  };
};
