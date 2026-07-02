import type Stripe from "stripe";
import { recordBillingPlanChanged } from "../../activity";
import { recomputeOverLimit } from "../../entitlements";
import { billingIntervalOrNull } from "../../helpers/coerce";
import { enqueueSyncBillingSummary } from "../../helpers/enqueue-sync-billing-summary";
import {
  logWebhookHandlerCompleted,
  logWebhookHandlerStarted,
} from "../../helpers/webhook-logging";
import {
  trySummaryWebhookStage,
  withWebhookStage,
} from "../../helpers/webhook-stages";
import { coerceActivityPlanKey } from "../billing-normalizers";
import {
  assertCustomerLinkage,
  resolveBillingForSubscription,
  syncSubscription,
} from "../billing-resolution";
import type { StripeWebhookDispatchContext } from "../context";
import { collectBillingActionTrigger } from "../deferred-publishes";
import { normalizeStripeSubscription } from "../stripe-objects";

export const handleCustomerSubscriptionUpdated = async (
  ctx: StripeWebhookDispatchContext,
  subscription: Stripe.Subscription,
): Promise<void> => {
  const normalized = withWebhookStage("subscription_updated.normalize", () =>
    normalizeStripeSubscription(subscription),
  );
  logWebhookHandlerStarted(ctx, {
    plan_key: normalized.planKey,
    billing_interval: normalized.billingInterval,
    subscription_status: normalized.subscriptionStatus,
  });
  const billing = await withWebhookStage(
    "subscription_updated.resolve_billing",
    () => resolveBillingForSubscription(ctx, normalized),
  );
  if (!billing) return;
  withWebhookStage("subscription_updated.assert_customer_linkage", () =>
    assertCustomerLinkage(billing, normalized.stripeCustomerId),
  );

  const planChanged =
    billing.planKey !== normalized.planKey ||
    billing.billingInterval !== normalized.billingInterval;
  const scheduledChangeApplied =
    billing.pendingPlanKey === normalized.planKey &&
    billing.pendingInterval === normalized.billingInterval &&
    planChanged;

  await withWebhookStage("subscription_updated.sync_subscription", () =>
    syncSubscription(ctx, billing, normalized, {
      clearPending: scheduledChangeApplied,
    }),
  );
  await withWebhookStage("subscription_updated.recompute_over_limit", () =>
    recomputeOverLimit(ctx.repos, billing.workspaceId),
  );
  const summaryRow = await trySummaryWebhookStage(
    ctx,
    "subscription_updated.enqueue_summary",
    () =>
      enqueueSyncBillingSummary(ctx.repos, {
        workspaceId: billing.workspaceId,
        reason: "customer_subscription_updated",
        stripeSubscriptionId: normalized.stripeSubscriptionId,
      }),
  );
  if (summaryRow)
    collectBillingActionTrigger(ctx.deferredPublishes, summaryRow);

  if (planChanged && !scheduledChangeApplied) {
    await withWebhookStage("subscription_updated.record_activity", () =>
      recordBillingPlanChanged(ctx.repos, {
        workspaceId: billing.workspaceId,
        fromPlanKey: coerceActivityPlanKey(billing.planKey),
        toPlanKey: normalized.planKey,
        fromInterval: billingIntervalOrNull(billing.billingInterval),
        toInterval: normalized.billingInterval,
        effectiveAt: new Date(),
      }),
    );
  }

  logWebhookHandlerCompleted(ctx, {
    workspace_id: billing.workspaceId,
    plan_key: normalized.planKey,
    billing_interval: normalized.billingInterval,
    subscription_status: normalized.subscriptionStatus,
    plan_changed: planChanged,
    pending_cleared: scheduledChangeApplied,
  });
};
