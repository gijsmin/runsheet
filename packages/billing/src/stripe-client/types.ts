import type Stripe from "stripe";
import type { PaidPlanKey } from "../constants";
import type { BillingInterval } from "../plan-catalog";

export type BillingStripePriceConfig = {
  pro: {
    monthly: string | null;
    yearly: string | null;
  };
  scale: {
    monthly: string | null;
    yearly: string | null;
  };
};

export type BillingStripeConfig = {
  secretKey: string | null;
  webhookSecret: string | null;
  priceIds: BillingStripePriceConfig;
};

export type CreateBillingStripeCustomerInput = {
  email: string;
  metadata: {
    workspaceId: string;
    workspaceSlug: string;
  };
};

export type CreateBillingStripeCheckoutSessionInput = {
  customerId: string;
  workspaceId: string;
  priceId: string;
  successUrl: string;
  cancelUrl: string;
  metadata: {
    workspaceId: string;
    planKey: PaidPlanKey;
    interval: BillingInterval;
  };
};

export type CreateBillingStripePortalSessionInput = {
  customerId: string;
  returnUrl: string;
};

export type ListBillingStripeInvoicesInput = {
  customerId: string;
  limit: number;
  startingAfter?: string;
};

export type BillingStripeInvoice = {
  stripeInvoiceId: string;
  amountDueCents: number;
  currency: string;
  status: string;
  createdAt: Date;
  hostedInvoiceUrl: string | null;
  invoicePdfUrl: string | null;
};

export type UpdateStripeSubscriptionPriceInput = {
  subscriptionId: string;
  subscriptionItemId: string;
  priceId: string;
};

export type SetStripeSubscriptionCancelAtPeriodEndInput = {
  subscriptionId: string;
  cancelAtPeriodEnd: boolean;
};

export type CreateStripeSubscriptionScheduleInput = {
  subscriptionId: string;
};

export type UpdateStripeSubscriptionScheduleInput = {
  scheduleId: string;
  currentPriceId: string;
  targetPriceId: string;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  quantity: number;
};

/**
 * Optional per-call options forwarded to the Stripe SDK's request-options
 * argument. Use {@link buildBillingIdempotencyKey} to construct the key.
 */
export type BillingStripeRequestOptions = {
  idempotencyKey?: string;
};

export type BillingStripeRetrieveOptions = {
  expand?: string[];
};

export type BillingStripeClient = {
  constructWebhookEvent: (rawBody: Buffer, signature: string) => Stripe.Event;
  retrieveCustomer: (
    customerId: string,
    options?: BillingStripeRetrieveOptions,
  ) => Promise<Stripe.Customer>;
  retrieveSubscription: (
    subscriptionId: string,
    options?: BillingStripeRetrieveOptions,
  ) => Promise<Stripe.Subscription>;
  updateSubscriptionPrice: (
    input: UpdateStripeSubscriptionPriceInput,
    options?: BillingStripeRequestOptions,
  ) => Promise<Stripe.Subscription>;
  setSubscriptionCancelAtPeriodEnd: (
    input: SetStripeSubscriptionCancelAtPeriodEndInput,
    options?: BillingStripeRequestOptions,
  ) => Promise<Stripe.Subscription>;
  createSubscriptionScheduleFromSubscription: (
    input: CreateStripeSubscriptionScheduleInput,
    options?: BillingStripeRequestOptions,
  ) => Promise<{ id: string }>;
  updateSubscriptionSchedule: (
    input: UpdateStripeSubscriptionScheduleInput,
    options?: BillingStripeRequestOptions,
  ) => Promise<{ id: string }>;
  createCustomer: (
    input: CreateBillingStripeCustomerInput,
    options?: BillingStripeRequestOptions,
  ) => Promise<{ id: string }>;
  createCheckoutSession: (
    input: CreateBillingStripeCheckoutSessionInput,
    options?: BillingStripeRequestOptions,
  ) => Promise<{ url: string }>;
  createPortalSession: (
    input: CreateBillingStripePortalSessionInput,
    options?: BillingStripeRequestOptions,
  ) => Promise<{ url: string }>;
  listInvoices: (
    input: ListBillingStripeInvoicesInput,
  ) => Promise<BillingStripeInvoice[]>;
};
