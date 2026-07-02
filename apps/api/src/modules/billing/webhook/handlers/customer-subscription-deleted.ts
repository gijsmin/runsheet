import { isFreePlan, PLANS } from "@runsheet/billing";
import type Stripe from "stripe";
import { env } from "@/app/config";
import { recordBillingSubscriptionCanceled } from "../../activity";
import { recomputeOverLimit } from "../../entitlements";
import { enqueueBillingSubscriptionCanceledEmail } from "../../helpers/billing-emails";
import { billingIntervalOrNull } from "../../helpers/coerce";
import {
  logWebhookHandlerCompleted,
  logWebhookHandlerStarted,
} from "../../helpers/webhook-logging";
import { withWebhookStage } from "../../helpers/webhook-stages";
import {
  coerceActivityPlanKey,
  coerceEmailPlanKey,
} from "../billing-normalizers";
import {
  assertCustomerLinkage,
  resolveBillingForSubscription,
} from "../billing-resolution";
import type { StripeWebhookDispatchContext } from "../context";
import { collectEmailTrigger } from "../deferred-publishes";
import { normalizeStripeSubscription } from "../stripe-objects";

export const handleCustomerSubscriptionDeleted = async (
  ctx: StripeWebhookDispatchContext,
  subscription: Stripe.Subscription,
): Promise<void> => {
  const normalized = withWebhookStage("subscription_deleted.normalize", () =>
    normalizeStripeSubscription(subscription),
  );
  logWebhookHandlerStarted(ctx, {
    plan_key: normalized.planKey,
    billing_interval: normalized.billingInterval,
    subscription_status: normalized.subscriptionStatus,
  });
  const billing = await withWebhookStage(
    "subscription_deleted.resolve_billing",
    () => resolveBillingForSubscription(ctx, normalized),
  );
  if (!billing) return;
  withWebhookStage("subscription_deleted.assert_customer_linkage", () =>
    assertCustomerLinkage(billing, normalized.stripeCustomerId),
  );

  const shouldRecordActivity =
    !isFreePlan(billing.planKey) ||
    billing.subscriptionStatus !== PLANS.FREE ||
    billing.stripeSubscriptionId !== null;
  await withWebhookStage("subscription_deleted.downgrade_to_free", () =>
    ctx.repos.workspaceBilling.downgradeToFreeFromStripe({
      workspaceId: billing.workspaceId,
    }),
  );
  await withWebhookStage("subscription_deleted.recompute_over_limit", () =>
    recomputeOverLimit(ctx.repos, billing.workspaceId),
  );

  if (shouldRecordActivity) {
    await withWebhookStage("subscription_deleted.record_activity", () =>
      recordBillingSubscriptionCanceled(ctx.repos, {
        workspaceId: billing.workspaceId,
        planKey: coerceActivityPlanKey(billing.planKey),
        interval: billingIntervalOrNull(billing.billingInterval),
      }),
    );
    const planKey = coerceEmailPlanKey(billing.planKey);
    const interval = billingIntervalOrNull(billing.billingInterval);
    if (planKey && interval) {
      const canceledEmail = await withWebhookStage(
        "subscription_deleted.enqueue_canceled_email",
        () =>
          enqueueBillingSubscriptionCanceledEmail(ctx.repos, env.email, {
            workspaceId: billing.workspaceId,
            planKey,
            billingInterval: interval,
            cancellationEffectiveAt: billing.currentPeriodEnd ?? new Date(),
          }),
      );
      collectEmailTrigger(
        ctx.deferredPublishes,
        billing.workspaceId,
        canceledEmail,
      );
    }
  }

  logWebhookHandlerCompleted(ctx, {
    workspace_id: billing.workspaceId,
    plan_key: PLANS.FREE,
    billing_interval: null,
    subscription_status: PLANS.FREE,
    activity_recorded: shouldRecordActivity,
  });
};
