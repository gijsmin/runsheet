import type { MutationResolvers } from "@generated/resolvers";
import { logger } from "@runsheet/observability";
import { ApiError, isApiError } from "@/core/errors/api-error";
import { assertWorkspaceActive } from "@/modules/workspaces/helpers/assertions";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { isPaidPlanKey, safeStripeFailureReason } from "../helpers/coerce";
import {
  fromGraphQLBillingInterval,
  fromGraphQLPlanKey,
  toWorkspaceBillingGraphQL,
} from "../mapper";
import { applySubscriptionPlanStripeChange } from "./change-workspace-subscription-plan/apply-stripe-change";
import { classifySubscriptionPlanChange } from "./change-workspace-subscription-plan/classify-change";
import { persistSubscriptionPlanChange } from "./change-workspace-subscription-plan/persist-change";

export const changeWorkspaceSubscriptionPlanResolver: NonNullable<
  MutationResolvers["changeWorkspaceSubscriptionPlan"]
> = async (_parent, { workspaceId, planKey, interval }, ctx) => {
  await requireWorkspacePermission(
    ctx,
    workspaceId,
    "workspace.billing.change_plan",
  );

  const targetPlanKey = fromGraphQLPlanKey(planKey);
  if (!isPaidPlanKey(targetPlanKey)) {
    throw new ApiError(
      "BILLING_INVALID_TARGET_PLAN",
      "Paid subscription changes are available only for Pro and Scale",
    );
  }
  const targetInterval = fromGraphQLBillingInterval(interval);

  const workspace = await ctx.loaders.workspaceById.load(workspaceId);
  assertWorkspaceActive(workspace);

  try {
    const intent = await classifySubscriptionPlanChange(ctx, {
      workspaceId,
      targetPlanKey,
      targetInterval,
    });
    if (intent.kind === "noop") {
      return toWorkspaceBillingGraphQL(intent.billing);
    }

    const stripeChange = await applySubscriptionPlanStripeChange(ctx, {
      workspaceId,
      intent,
      targetPlanKey,
      targetInterval,
    });
    const row = await persistSubscriptionPlanChange(ctx, {
      workspaceId,
      intent,
      stripeChange,
      targetPlanKey,
      targetInterval,
    });
    return toWorkspaceBillingGraphQL(row);
  } catch (err) {
    if (isApiError(err)) throw err;
    logger.warn({
      workspace_id: workspaceId,
      target_plan_key: targetPlanKey,
      target_interval: targetInterval,
      reason: safeStripeFailureReason(err),
      msg: "billing.subscription_update_failed",
    });
    throw new ApiError(
      "BILLING_STRIPE_UPDATE_FAILED",
      "Subscription could not be updated",
    );
  }
};
