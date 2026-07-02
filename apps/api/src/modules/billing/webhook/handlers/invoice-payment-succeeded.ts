import { isFreePlan, PLANS } from "@runsheet/billing";
import { logger } from "@runsheet/observability";
import type Stripe from "stripe";
import { env } from "@/app/config";
import {
  enqueueBillingPaymentSucceededEmail,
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
import { coerceEmailPlanKey } from "../billing-normalizers";
import { resolveBillingForInvoice } from "../billing-resolution";
import type { StripeWebhookDispatchContext } from "../context";
import { collectEmailTrigger } from "../deferred-publishes";

export const handleInvoicePaymentSucceeded = async (
  ctx: StripeWebhookDispatchContext,
  invoice: Stripe.Invoice,
): Promise<void> => {
  logWebhookHandlerStarted(ctx);
  const billing = await withWebhookStage(
    "invoice_payment_succeeded.resolve",
    () => resolveBillingForInvoice(ctx, invoice),
  );
  if (billing && !isFreePlan(billing.planKey)) {
    await withWebhookStage("invoice_payment_succeeded.sync_status", () =>
      ctx.repos.workspaceBilling.setSubscriptionStatusFromStripe({
        workspaceId: billing.workspaceId,
        subscriptionStatus: "active",
      }),
    );
    await trySummaryWebhookStage(
      ctx,
      "invoice_payment_succeeded.clear_retry",
      () =>
        ctx.repos.workspaceBilling.clearNextPaymentAttemptAt({
          workspaceId: billing.workspaceId,
        }),
    );
  }

  logger.info({
    event: "billing.invoice_payment_succeeded",
    workspace_id: billing?.workspaceId ?? null,
    event_type: ctx.event.type,
    stripe_event_id_hash: ctx.eventIdHash,
    msg: "billing.invoice_payment_succeeded",
  });

  if (billing && !isFreePlan(billing.planKey)) {
    const planKey = coerceEmailPlanKey(billing.planKey);
    const interval = billingIntervalOrNull(billing.billingInterval);
    if (planKey && interval) {
      const succeededEmail = await withWebhookStage(
        "invoice_payment_succeeded.enqueue_email",
        () =>
          enqueueBillingPaymentSucceededEmail(ctx.repos, env.email, {
            workspaceId: billing.workspaceId,
            planKey,
            billingInterval: interval,
            amountPaid: formatStripeInvoiceAmount(invoice),
            eventIdHash: ctx.eventIdHash,
          }),
      );
      collectEmailTrigger(
        ctx.deferredPublishes,
        billing.workspaceId,
        succeededEmail,
      );
    }
  }

  logWebhookHandlerCompleted(ctx, {
    workspace_id: billing?.workspaceId ?? null,
    subscription_status: isFreePlan(billing?.planKey) ? PLANS.FREE : "active",
  });
};
