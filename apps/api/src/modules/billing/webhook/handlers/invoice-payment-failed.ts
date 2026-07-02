import { isFreePlan, PLANS } from "@runsheet/billing";
import { logger } from "@runsheet/observability";
import type Stripe from "stripe";
import { env } from "@/app/config";
import {
  enqueueBillingPaymentFailedEmail,
  formatStripeInvoiceAmount,
} from "../../helpers/billing-emails";
import { billingIntervalOrNull } from "../../helpers/coerce";
import {
  logWebhookHandlerCompleted,
  logWebhookHandlerStarted,
} from "../../helpers/webhook-logging";
import {
  trySummaryWebhookStage,
  withWebhookStage,
} from "../../helpers/webhook-stages";
import {
  coerceEmailPlanKey,
  getInvoiceCustomerEmail,
  getInvoiceNextPaymentAttemptAt,
} from "../billing-normalizers";
import { resolveBillingForInvoice } from "../billing-resolution";
import type { StripeWebhookDispatchContext } from "../context";
import { collectEmailTrigger } from "../deferred-publishes";

export const handleInvoicePaymentFailed = async (
  ctx: StripeWebhookDispatchContext,
  invoice: Stripe.Invoice,
): Promise<void> => {
  logWebhookHandlerStarted(ctx);
  const billing = await withWebhookStage("invoice_payment_failed.resolve", () =>
    resolveBillingForInvoice(ctx, invoice),
  );
  if (billing && !isFreePlan(billing.planKey)) {
    await withWebhookStage("invoice_payment_failed.sync_status", () =>
      ctx.repos.workspaceBilling.setSubscriptionStatusFromStripe({
        workspaceId: billing.workspaceId,
        subscriptionStatus: "past_due",
      }),
    );
    await trySummaryWebhookStage(
      ctx,
      "invoice_payment_failed.update_summary",
      async () => {
        const nextPaymentAttemptAt = getInvoiceNextPaymentAttemptAt(invoice);
        if (nextPaymentAttemptAt) {
          await ctx.repos.workspaceBilling.updateNextPaymentAttemptAt({
            workspaceId: billing.workspaceId,
            nextPaymentAttemptAt,
          });
        }
        if (!billing.billingEmail) {
          await ctx.repos.workspaceBilling.updateBillingEmail({
            workspaceId: billing.workspaceId,
            billingEmail: getInvoiceCustomerEmail(invoice),
          });
        }
      },
    );
  }

  logger.warn({
    event: "billing.invoice_payment_failed",
    workspace_id: billing?.workspaceId ?? null,
    event_type: ctx.event.type,
    stripe_event_id_hash: ctx.eventIdHash,
    msg: "billing.invoice_payment_failed",
  });

  if (billing && !isFreePlan(billing.planKey)) {
    const planKey = coerceEmailPlanKey(billing.planKey);
    const interval = billingIntervalOrNull(billing.billingInterval);
    if (planKey && interval) {
      const failedEmail = await withWebhookStage(
        "invoice_payment_failed.enqueue_email",
        () =>
          enqueueBillingPaymentFailedEmail(ctx.repos, env.email, {
            workspaceId: billing.workspaceId,
            planKey,
            billingInterval: interval,
            amountDue: formatStripeInvoiceAmount(invoice, "due"),
            eventIdHash: ctx.eventIdHash,
          }),
      );
      collectEmailTrigger(
        ctx.deferredPublishes,
        billing.workspaceId,
        failedEmail,
      );
    }
  }

  logWebhookHandlerCompleted(ctx, {
    workspace_id: billing?.workspaceId ?? null,
    subscription_status: isFreePlan(billing?.planKey) ? PLANS.FREE : "past_due",
  });
};
