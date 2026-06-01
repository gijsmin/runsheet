import type { MutationResolvers } from "@generated/resolvers";
import { resolveStripePriceId } from "@runsheet/billing/stripe-client";
import { logger } from "@runsheet/observability";
import { env } from "@/app/config";
import { ApiError, isApiError } from "@/core/errors/api-error";
import { assertWorkspaceActive } from "@/modules/workspaces/helpers/assertions";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { isPaidPlanKey, safeStripeFailureReason } from "../helpers/coerce";
import { buildBillingSettingsUrl } from "../helpers/dashboard-urls";
import { getOrCreateStripeCustomer } from "../helpers/get-or-create-stripe-customer";
import { buildBillingIdempotencyKey } from "../helpers/idempotency";
import { fromGraphQLBillingInterval, fromGraphQLPlanKey } from "../mapper";

export const startWorkspaceCheckoutResolver: NonNullable<
  MutationResolvers["startWorkspaceCheckout"]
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
      "Checkout is available only for Pro and Scale",
    );
  }
  const targetInterval = fromGraphQLBillingInterval(interval);

  const workspace = await ctx.loaders.workspaceById.load(workspaceId);
  assertWorkspaceActive(workspace);

  try {
    const priceId = resolveStripePriceId(
      env.stripe,
      targetPlanKey,
      targetInterval,
    );
    const customerId = await getOrCreateStripeCustomer({
      db: ctx.db,
      billingStripe: ctx.billingStripe,
      workspace,
    });
    const dashboardOrigin = env.dashboardOrigins[0] ?? "http://localhost:3300";

    const session = await ctx.billingStripe.createCheckoutSession(
      {
        customerId,
        workspaceId,
        priceId,
        successUrl: buildBillingSettingsUrl(
          dashboardOrigin,
          workspace.slug,
          "success",
        ),
        cancelUrl: buildBillingSettingsUrl(
          dashboardOrigin,
          workspace.slug,
          "cancelled",
        ),
        metadata: {
          workspaceId,
          planKey: targetPlanKey,
          interval: targetInterval,
        },
      },
      {
        idempotencyKey: buildBillingIdempotencyKey(
          "start-checkout",
          workspaceId,
          targetPlanKey,
          targetInterval,
        ),
      },
    );

    return { checkoutUrl: session.url };
  } catch (err) {
    if (isApiError(err) && err.code === "BILLING_SUBSCRIPTION_ALREADY_EXISTS") {
      throw err;
    }

    logger.warn({
      workspace_id: workspaceId,
      plan_key: targetPlanKey,
      interval: targetInterval,
      reason: safeStripeFailureReason(err),
      msg: "billing.checkout_session_failed",
    });
    throw new ApiError(
      "BILLING_STRIPE_CHECKOUT_FAILED",
      "Checkout could not be started",
    );
  }
};
