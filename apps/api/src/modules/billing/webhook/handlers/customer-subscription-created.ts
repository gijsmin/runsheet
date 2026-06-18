import type Stripe from "stripe";
import { env } from "@/app/config";
import { recordBillingSubscriptionStarted } from "../../activity";
import { recomputeOverLimit } from "../../entitlements";
import { enqueueBillingSubscriptionStartedEmail } from "../../helpers/billing-emails";
import { enqueueSyncBillingSummary } from "../../helpers/enqueue-sync-billing-summary";
import {
  logWebhookHandlerCompleted,
  logWebhookHandlerStarted,
} from "../../helpers/webhook-logging";
import {
  trySummaryWebhookStage,
  withWebhookStage,
} from "../../helpers/webhook-stages";
import { requireCurrentPeriodEnd } from "../billing-normalizers";
import {
  assertCustomerLinkage,
  resolveBillingForSubscription,
  syncSubscription,
} from "../billing-resolution";
import type { StripeWebhookDispatchContext } from "../context";
import {
  collectBillingActionTrigger,
  collectEmailTrigger,
} from "../deferred-publishes";
import { normalizeStripeSubscription } from "../stripe-objects";

export const handleCustomerSubscriptionCreated = async (
  ctx: StripeWebhookDispatchContext,
  subscription: Stripe.Subscription,
): Promise<void> => {
  const normalized = withWebhookStage("subscription_created.normalize", () =>
    normalizeStripeSubscription(subscription),
  );
  logWebhookHandlerStarted(ctx, {
    plan_key: normalized.planKey,
    billing_interval: normalized.billingInterval,
    subscription_status: normalized.subscriptionStatus,
  });
  const billing = await withWebhookStage(
    "subscription_created.resolve_billing",
    () => resolveBillingForSubscription(ctx, normalized),
  );
  if (!billing) return;
  withWebhookStage("subscription_created.assert_customer_linkage", () =>
    assertCustomerLinkage(billing, normalized.stripeCustomerId),
  );

  const shouldRecordActivity =
    billing.stripeSubscriptionId !== normalized.stripeSubscriptionId;
  await withWebhookStage("subscription_created.sync_subscription", () =>
    syncSubscription(ctx, billing, normalized),
  );
  // Recompute over-limit against the just-synced plan so the typical first
  // upgrade clears the flag immediately instead of waiting for the next
  // subscription.updated event or the hourly reconciliation job.
  await withWebhookStage("subscription_created.recompute_over_limit", () =>
    recomputeOverLimit(ctx.repos, billing.workspaceId),
  );
  const summaryRow = await trySummaryWebhookStage(
    ctx,
    "subscription_created.enqueue_summary",
    () =>
      enqueueSyncBillingSummary(ctx.repos, {
        workspaceId: billing.workspaceId,
        reason: "customer_subscription_created",
        stripeSubscriptionId: normalized.stripeSubscriptionId,
      }),
  );
  if (summaryRow)
    collectBillingActionTrigger(ctx.deferredPublishes, summaryRow);
  if (shouldRecordActivity) {
    const currentPeriodEnd = withWebhookStage(
      "subscription_created.require_current_period_end",
      () =>
        requireCurrentPeriodEnd(
          normalized.currentPeriodEnd,
          "Stripe subscription",
        ),
    );
    await withWebhookStage("subscription_created.record_activity", () =>
      recordBillingSubscriptionStarted(ctx.repos, {
        workspaceId: billing.workspaceId,
        planKey: normalized.planKey,
        interval: normalized.billingInterval,
      }),
    );
    const startedEmail = await withWebhookStage(
      "subscription_created.enqueue_started_email",
      () =>
        enqueueBillingSubscriptionStartedEmail(ctx.repos, env.email, {
          workspaceId: billing.workspaceId,
          planKey: normalized.planKey,
          billingInterval: normalized.billingInterval,
          currentPeriodEnd,
          eventIdHash: ctx.eventIdHash,
        }),
    );
    collectEmailTrigger(
      ctx.deferredPublishes,
      billing.workspaceId,
      startedEmail,
    );
  }

  logWebhookHandlerCompleted(ctx, {
    workspace_id: billing.workspaceId,
    plan_key: normalized.planKey,
    billing_interval: normalized.billingInterval,
    subscription_status: normalized.subscriptionStatus,
    activity_recorded: shouldRecordActivity,
  });
};
