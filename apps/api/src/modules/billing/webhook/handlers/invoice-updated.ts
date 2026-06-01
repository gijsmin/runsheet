import { isFreePlan } from "@runsheet/billing";
import type Stripe from "stripe";
import {
  logWebhookHandlerCompleted,
  logWebhookHandlerStarted,
} from "../../helpers/webhook-logging";
import {
  trySummaryWebhookStage,
  withWebhookStage,
} from "../../helpers/webhook-stages";
import {
  getInvoiceNextPaymentAttemptAt,
  isInvoicePaidOrClosed,
} from "../billing-normalizers";
import { resolveBillingForInvoice } from "../billing-resolution";
import type { StripeWebhookDispatchContext } from "../context";

export const handleInvoiceUpdated = async (
  ctx: StripeWebhookDispatchContext,
  invoice: Stripe.Invoice,
): Promise<void> => {
  logWebhookHandlerStarted(ctx);
  const billing = await withWebhookStage("invoice_updated.resolve", () =>
    resolveBillingForInvoice(ctx, invoice),
  );
  if (billing && !isFreePlan(billing.planKey)) {
    await trySummaryWebhookStage(ctx, "invoice_updated.update_retry", () => {
      const nextPaymentAttemptAt = getInvoiceNextPaymentAttemptAt(invoice);
      if (nextPaymentAttemptAt) {
        return ctx.repos.workspaceBilling.updateNextPaymentAttemptAt({
          workspaceId: billing.workspaceId,
          nextPaymentAttemptAt,
        });
      }
      if (isInvoicePaidOrClosed(invoice)) {
        return ctx.repos.workspaceBilling.clearNextPaymentAttemptAt({
          workspaceId: billing.workspaceId,
        });
      }
      return Promise.resolve(null);
    });
  }
  logWebhookHandlerCompleted(ctx, {
    workspace_id: billing?.workspaceId ?? null,
  });
};
