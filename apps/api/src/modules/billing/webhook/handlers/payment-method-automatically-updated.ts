import type Stripe from "stripe";
import type { StripeWebhookDispatchContext } from "../context";
import { handlePaymentMethodSummaryRefresh } from "./payment-method-summary";

export const handlePaymentMethodAutomaticallyUpdated = async (
  ctx: StripeWebhookDispatchContext,
  paymentMethod: Stripe.PaymentMethod,
): Promise<void> =>
  handlePaymentMethodSummaryRefresh(
    ctx,
    paymentMethod,
    "payment_method_automatically_updated",
  );
