import { logger } from "@runsheet/observability";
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
import {
  requireCurrentPeriodEnd,
  requireStripeObjectId,
} from "../billing-normalizers";
import {
  assertCustomerLinkage,
  resolveCheckoutSessionSubscription,
  syncSubscription,
} from "../billing-resolution";
import type { StripeWebhookDispatchContext } from "../context";
import {
  collectBillingActionTrigger,
  collectEmailTrigger,
} from "../deferred-publishes";
import {
  normalizeStripeSubscription,
  parseCheckoutSessionMetadata,
} from "../stripe-objects";

export const handleCheckoutSessionCompleted = async (
  ctx: StripeWebhookDispatchContext,
  session: Stripe.Checkout.Session,
): Promise<void> => {
  const metadata = withWebhookStage("checkout.parse_metadata", () =>
    parseCheckoutSessionMetadata(session.metadata),
  );
  logWebhookHandlerStarted(ctx, {
    workspace_id: metadata.workspaceId,
    plan_key: metadata.planKey,
    billing_interval: metadata.interval,
  });
  const customerId = withWebhookStage("checkout.read_customer", () =>
    requireStripeObjectId(session.customer, "Stripe Checkout Session customer"),
  );

  const subscription = await withWebhookStage(
    "checkout.resolve_subscription",
    () => resolveCheckoutSessionSubscription(ctx, session),
  );
  const normalized = withWebhookStage("checkout.normalize_subscription", () =>
    normalizeStripeSubscription(subscription),
  );
  withWebhookStage("checkout.validate_subscription", () => {
    if (normalized.stripeCustomerId !== customerId) {
      throw new Error(
        "Stripe Checkout Session customer does not match subscription",
      );
    }
    if (
      normalized.planKey !== metadata.planKey ||
      normalized.billingInterval !== metadata.interval
    ) {
      throw new Error("Stripe Checkout Session metadata does not match price");
    }
  });

  const billing = await withWebhookStage(
    "checkout.find_workspace_billing",
    () =>
      ctx.repos.workspaceBilling.findByWorkspaceIdForUpdate(
        metadata.workspaceId,
      ),
  );
  if (!billing) {
    logger.warn({
      event: "billing.webhook_handler_skipped",
      handler: ctx.event.type,
      workspace_id: metadata.workspaceId,
      event_type: ctx.event.type,
      stripe_event_id_hash: ctx.eventIdHash,
      msg: "billing.webhook_workspace_billing_missing",
    });
    return;
  }
  withWebhookStage("checkout.assert_customer_linkage", () =>
    assertCustomerLinkage(billing, customerId),
  );

  const shouldRecordActivity =
    billing.stripeSubscriptionId !== normalized.stripeSubscriptionId;
  await withWebhookStage("checkout.sync_subscription", () =>
    syncSubscription(ctx, billing, normalized),
  );
  // Recompute over-limit against the just-synced plan so a Checkout upgrade
  // clears the flag immediately instead of waiting for subscription.updated or
  // the hourly reconciliation job.
  await withWebhookStage("checkout.recompute_over_limit", () =>
    recomputeOverLimit(ctx.repos, billing.workspaceId),
  );
  const summaryRow = await trySummaryWebhookStage(
    ctx,
    "checkout.update_summary",
    async () => {
      if (!billing.billingEmail) {
        await ctx.repos.workspaceBilling.updateBillingEmail({
          workspaceId: billing.workspaceId,
          billingEmail: session.customer_email,
        });
      }
      return enqueueSyncBillingSummary(ctx.repos, {
        workspaceId: billing.workspaceId,
        reason: "checkout_session_completed",
        stripeSubscriptionId: normalized.stripeSubscriptionId,
      });
    },
  );
  if (summaryRow)
    collectBillingActionTrigger(ctx.deferredPublishes, summaryRow);
  if (shouldRecordActivity) {
    const currentPeriodEnd = withWebhookStage(
      "checkout.require_current_period_end",
      () =>
        requireCurrentPeriodEnd(
          normalized.currentPeriodEnd,
          "Stripe Checkout subscription",
        ),
    );
    await withWebhookStage("checkout.record_activity", () =>
      recordBillingSubscriptionStarted(ctx.repos, {
        workspaceId: billing.workspaceId,
        planKey: normalized.planKey,
        interval: normalized.billingInterval,
      }),
    );
    const startedEmail = await withWebhookStage(
      "checkout.enqueue_started_email",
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
    workspace_id: metadata.workspaceId,
    plan_key: normalized.planKey,
    billing_interval: normalized.billingInterval,
    subscription_status: normalized.subscriptionStatus,
    activity_recorded: shouldRecordActivity,
  });
};
