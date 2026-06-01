import { logger } from "@runsheet/observability";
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
import { resolveBillingForCustomerId } from "../billing-resolution";
import type { StripeWebhookDispatchContext } from "../context";
import { collectBillingActionTrigger } from "../deferred-publishes";

export const handleCustomerUpdated = async (
  ctx: StripeWebhookDispatchContext,
  customer: Stripe.Customer,
): Promise<void> => {
  logWebhookHandlerStarted(ctx);
  const billing = await withWebhookStage(
    "customer_updated.resolve_billing",
    () => resolveBillingForCustomerId(ctx, customer.id),
  );
  if (billing) {
    const summaryResult = await trySummaryWebhookStage(
      ctx,
      "customer_updated.update_summary",
      () =>
        Promise.all([
          ctx.repos.workspaceBilling.updateBillingEmail({
            workspaceId: billing.workspaceId,
            billingEmail: customer.email,
          }),
          enqueueSyncBillingSummary(ctx.repos, {
            workspaceId: billing.workspaceId,
            reason: "customer_updated",
            stripeSubscriptionId: billing.stripeSubscriptionId,
          }),
        ]),
    );
    if (summaryResult) {
      collectBillingActionTrigger(ctx.deferredPublishes, summaryResult[1]);
    }
  }
  logger.info({
    event: "billing.customer_updated",
    workspace_id: billing?.workspaceId ?? null,
    event_type: ctx.event.type,
    stripe_event_id_hash: ctx.eventIdHash,
    msg: "billing.customer_updated",
  });
  logWebhookHandlerCompleted(ctx, {
    workspace_id: billing?.workspaceId ?? null,
  });
};
