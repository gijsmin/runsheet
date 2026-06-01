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

export const handlePaymentMethodAutomaticallyUpdated = async (
  ctx: StripeWebhookDispatchContext,
  paymentMethod: Stripe.PaymentMethod,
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
          reason: "payment_method_automatically_updated",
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
