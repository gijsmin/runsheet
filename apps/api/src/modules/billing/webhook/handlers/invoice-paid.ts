import type Stripe from "stripe";
import type { StripeWebhookDispatchContext } from "../context";
import { handleInvoicePaymentSucceeded } from "./invoice-payment-succeeded";

export const handleInvoicePaid = (
  ctx: StripeWebhookDispatchContext,
  invoice: Stripe.Invoice,
): Promise<void> => handleInvoicePaymentSucceeded(ctx, invoice);
