import type { WorkspaceBilling } from "@runsheet/database";
import { logger } from "@runsheet/observability";
import type Stripe from "stripe";
import type { StripeWebhookDispatchContext } from "./context";
import {
  getInvoiceSubscriptionId,
  getStripeObjectId,
  type NormalizedStripeSubscription,
} from "./stripe-objects";

export const resolveCheckoutSessionSubscription = async (
  ctx: StripeWebhookDispatchContext,
  session: Stripe.Checkout.Session,
): Promise<Stripe.Subscription> => {
  if (
    typeof session.subscription === "object" &&
    session.subscription !== null
  ) {
    return session.subscription;
  }
  if (!session.subscription) {
    throw new Error("Stripe Checkout Session subscription is missing");
  }
  return ctx.billingStripe.retrieveSubscription(session.subscription);
};

export const resolveBillingForSubscription = async (
  ctx: StripeWebhookDispatchContext,
  normalized: NormalizedStripeSubscription,
): Promise<WorkspaceBilling | null> => {
  const bySubscription =
    await ctx.repos.workspaceBilling.findByStripeSubscriptionIdForUpdate(
      normalized.stripeSubscriptionId,
    );
  if (bySubscription) return bySubscription;

  const byCustomer =
    await ctx.repos.workspaceBilling.findByStripeCustomerIdForUpdate(
      normalized.stripeCustomerId,
    );
  if (!byCustomer) {
    logger.info({
      event: "billing.webhook_untracked_subscription",
      handler: ctx.event.type,
      event_type: ctx.event.type,
      stripe_event_id_hash: ctx.eventIdHash,
      msg: "billing.webhook_untracked_subscription",
    });
  }
  return byCustomer;
};

export const resolveBillingForInvoice = async (
  ctx: StripeWebhookDispatchContext,
  invoice: Stripe.Invoice,
): Promise<WorkspaceBilling | null> => {
  const subscriptionId = getInvoiceSubscriptionId(invoice);
  if (subscriptionId) {
    const bySubscription =
      await ctx.repos.workspaceBilling.findByStripeSubscriptionIdForUpdate(
        subscriptionId,
      );
    if (bySubscription) return bySubscription;
  }

  const customerId = getStripeObjectId(invoice.customer);
  if (!customerId) return null;
  return ctx.repos.workspaceBilling.findByStripeCustomerIdForUpdate(customerId);
};

export const resolveBillingForCustomerId = (
  ctx: StripeWebhookDispatchContext,
  customerId: string,
): Promise<WorkspaceBilling | null> =>
  ctx.repos.workspaceBilling.findByStripeCustomerIdForUpdate(customerId);

export const resolveBillingForCharge = async (
  ctx: StripeWebhookDispatchContext,
  charge: Stripe.Charge,
): Promise<WorkspaceBilling | null> => {
  const customerId = getStripeObjectId(charge.customer);
  return customerId ? resolveBillingForCustomerId(ctx, customerId) : null;
};

export const resolveBillingForPaymentMethod = async (
  ctx: StripeWebhookDispatchContext,
  paymentMethod: Stripe.PaymentMethod,
): Promise<WorkspaceBilling | null> => {
  const customerId = getStripeObjectId(paymentMethod.customer);
  return customerId ? resolveBillingForCustomerId(ctx, customerId) : null;
};

export const syncSubscription = (
  ctx: StripeWebhookDispatchContext,
  billing: WorkspaceBilling,
  normalized: NormalizedStripeSubscription,
  options: { clearPending?: boolean } = {},
): Promise<WorkspaceBilling> =>
  ctx.repos.workspaceBilling.syncStripeSubscription({
    workspaceId: billing.workspaceId,
    stripeCustomerId: normalized.stripeCustomerId,
    stripeSubscriptionId: normalized.stripeSubscriptionId,
    planKey: normalized.planKey,
    billingInterval: normalized.billingInterval,
    subscriptionStatus: normalized.subscriptionStatus,
    currentPeriodEnd: normalized.currentPeriodEnd,
    cancelAtPeriodEnd: normalized.cancelAtPeriodEnd,
    clearPending: options.clearPending ?? false,
    // Stripe `event.created` is in seconds; gates stale out-of-order webhooks.
    eventCreatedAt: new Date(ctx.event.created * 1000),
  });

export const assertCustomerLinkage = (
  billing: WorkspaceBilling,
  stripeCustomerId: string,
): void => {
  if (
    billing.stripeCustomerId !== null &&
    billing.stripeCustomerId !== stripeCustomerId
  ) {
    throw new Error("Stripe customer does not match workspace billing row");
  }
};
