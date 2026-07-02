import { createHmac } from "node:crypto";
import { logger } from "@runsheet/observability";
import type Stripe from "stripe";
import { env } from "@/app/config";
import { assertNever } from "@/core/assert-never";
import type { StripeWebhookDispatchContext } from "./context";
import { handleChargeSucceeded } from "./handlers/charge-succeeded";
import { handleCheckoutSessionCompleted } from "./handlers/checkout-session-completed";
import { handleCustomerSubscriptionCreated } from "./handlers/customer-subscription-created";
import { handleCustomerSubscriptionDeleted } from "./handlers/customer-subscription-deleted";
import { handleCustomerSubscriptionUpdated } from "./handlers/customer-subscription-updated";
import { handleCustomerUpdated } from "./handlers/customer-updated";
import { handleInvoicePaymentFailed } from "./handlers/invoice-payment-failed";
import { handleInvoicePaymentSucceeded } from "./handlers/invoice-payment-succeeded";
import { handleInvoiceUpdated } from "./handlers/invoice-updated";
import { handlePaymentMethodSummaryRefresh } from "./handlers/payment-method-summary";

const SUPPORTED_STRIPE_WEBHOOK_EVENT_TYPES = [
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "invoice.payment_succeeded",
  "invoice.paid",
  "invoice.payment_failed",
  "invoice.updated",
  "customer.updated",
  "charge.succeeded",
  "payment_method.attached",
  "payment_method.automatically_updated",
  "payment_method.detached",
] as const;

type SupportedStripeWebhookEventType =
  (typeof SUPPORTED_STRIPE_WEBHOOK_EVENT_TYPES)[number];

export const dispatchStripeWebhookEvent = async (
  ctx: StripeWebhookDispatchContext,
): Promise<void> => {
  if (!isSupportedStripeWebhookEventType(ctx.event.type)) {
    logger.info({
      event_type: ctx.event.type,
      stripe_event_id_hash: ctx.eventIdHash,
      msg: "billing.webhook_unsupported_event",
    });
    return;
  }

  await dispatchSupportedStripeWebhookEvent(ctx, ctx.event.type);
};

const dispatchSupportedStripeWebhookEvent = async (
  ctx: StripeWebhookDispatchContext,
  eventType: SupportedStripeWebhookEventType,
): Promise<void> => {
  switch (eventType) {
    case "checkout.session.completed":
      await handleCheckoutSessionCompleted(
        ctx,
        ctx.event.data.object as Stripe.Checkout.Session,
      );
      return;
    case "customer.subscription.created":
      await handleCustomerSubscriptionCreated(
        ctx,
        ctx.event.data.object as Stripe.Subscription,
      );
      return;
    case "customer.subscription.updated":
      await handleCustomerSubscriptionUpdated(
        ctx,
        ctx.event.data.object as Stripe.Subscription,
      );
      return;
    case "customer.subscription.deleted":
      await handleCustomerSubscriptionDeleted(
        ctx,
        ctx.event.data.object as Stripe.Subscription,
      );
      return;
    case "invoice.payment_succeeded":
      await handleInvoicePaymentSucceeded(
        ctx,
        ctx.event.data.object as Stripe.Invoice,
      );
      return;
    case "invoice.paid":
      await handleInvoicePaymentSucceeded(
        ctx,
        ctx.event.data.object as Stripe.Invoice,
      );
      return;
    case "invoice.payment_failed":
      await handleInvoicePaymentFailed(
        ctx,
        ctx.event.data.object as Stripe.Invoice,
      );
      return;
    case "invoice.updated":
      await handleInvoiceUpdated(ctx, ctx.event.data.object as Stripe.Invoice);
      return;
    case "customer.updated":
      await handleCustomerUpdated(
        ctx,
        ctx.event.data.object as Stripe.Customer,
      );
      return;
    case "charge.succeeded":
      await handleChargeSucceeded(ctx, ctx.event.data.object as Stripe.Charge);
      return;
    case "payment_method.attached":
      await handlePaymentMethodSummaryRefresh(
        ctx,
        ctx.event.data.object as Stripe.PaymentMethod,
        "payment_method_attached",
      );
      return;
    case "payment_method.automatically_updated":
      await handlePaymentMethodSummaryRefresh(
        ctx,
        ctx.event.data.object as Stripe.PaymentMethod,
        "payment_method_automatically_updated",
      );
      return;
    case "payment_method.detached":
      await handlePaymentMethodSummaryRefresh(
        ctx,
        ctx.event.data.object as Stripe.PaymentMethod,
        "payment_method_detached",
      );
      return;
    default:
      return assertNever(eventType, "Stripe webhook dispatch");
  }
};

const isSupportedStripeWebhookEventType = (
  eventType: string,
): eventType is SupportedStripeWebhookEventType =>
  (SUPPORTED_STRIPE_WEBHOOK_EVENT_TYPES as readonly string[]).includes(
    eventType,
  );

export const hashStripeEventId = (stripeEventId: string): string =>
  createHmac("sha256", env.TOKEN_SECRET)
    .update(stripeEventId)
    .digest("hex")
    .slice(0, 32);
