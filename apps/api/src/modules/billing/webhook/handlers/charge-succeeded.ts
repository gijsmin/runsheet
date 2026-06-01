import { isFreePlan } from "@runsheet/billing";
import { extractSafePaymentMethodSummaryFromCharge } from "@runsheet/billing/sync-billing-summary";
import type Stripe from "stripe";
import {
  logWebhookHandlerCompleted,
  logWebhookHandlerStarted,
} from "../../helpers/webhook-logging";
import {
  trySummaryWebhookStage,
  withWebhookStage,
} from "../../helpers/webhook-stages";
import { resolveBillingForCharge } from "../billing-resolution";
import type { StripeWebhookDispatchContext } from "../context";

export const handleChargeSucceeded = async (
  ctx: StripeWebhookDispatchContext,
  charge: Stripe.Charge,
): Promise<void> => {
  logWebhookHandlerStarted(ctx);
  const billing = await withWebhookStage(
    "charge_succeeded.resolve_billing",
    () => resolveBillingForCharge(ctx, charge),
  );
  if (billing && !isFreePlan(billing.planKey)) {
    await trySummaryWebhookStage(
      ctx,
      "charge_succeeded.update_safe_summary",
      async () => {
        const paymentMethod = extractSafePaymentMethodSummaryFromCharge(charge);
        if (paymentMethod) {
          await ctx.repos.workspaceBilling.updatePaymentMethodSummary({
            workspaceId: billing.workspaceId,
            brand: paymentMethod.brand,
            last4: paymentMethod.last4,
            expMonth: paymentMethod.expMonth,
            expYear: paymentMethod.expYear,
          });
        }
        if (!billing.billingEmail) {
          await ctx.repos.workspaceBilling.updateBillingEmail({
            workspaceId: billing.workspaceId,
            billingEmail: charge.billing_details?.email,
          });
        }
      },
    );
  }
  logWebhookHandlerCompleted(ctx, {
    workspace_id: billing?.workspaceId ?? null,
  });
};
