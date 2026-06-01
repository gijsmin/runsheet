import type Stripe from "stripe";
import { enqueueSyncBillingSummary } from "../../helpers/enqueue-sync-billing-summary";
import {
  logWebhookHandlerCompleted,
  logWebhookHandlerStarted,
} from "../../helpers/webhook-logging";
import {
  trySummaryWebhookStage,
  withWebhookStage,
} from "../../helpers/webhook-stages";
import { resolveBillingForPaymentMethod } from "../billing-resolution";
import type { StripeWebhookDispatchContext } from "../context";
import { collectBillingActionTrigger } from "../deferred-publishes";

type PaymentMethodSummaryReason =
  | "payment_method_attached"
  | "payment_method_automatically_updated"
  | "payment_method_detached";

/** Enqueues a safe billing-summary refresh for payment-method webhook events. */
export const handlePaymentMethodSummaryRefresh = async (
  ctx: StripeWebhookDispatchContext,
  paymentMethod: Stripe.PaymentMethod,
  reason: PaymentMethodSummaryReason,
): Promise<void> => {
  logWebhookHandlerStarted(ctx);
  const billing = await withWebhookStage("payment_method.resolve_billing", () =>
    resolveBillingForPaymentMethod(ctx, paymentMethod),
  );
  if (billing) {
    const summaryRow = await trySummaryWebhookStage(
      ctx,
      "payment_method.enqueue_summary",
      () =>
        enqueueSyncBillingSummary(ctx.repos, {
          workspaceId: billing.workspaceId,
          reason,
          stripeSubscriptionId: billing.stripeSubscriptionId,
        }),
    );
    if (summaryRow)
      collectBillingActionTrigger(ctx.deferredPublishes, summaryRow);
  }
  logWebhookHandlerCompleted(ctx, {
    workspace_id: billing?.workspaceId ?? null,
  });
};
