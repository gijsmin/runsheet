import Stripe from "stripe";
import { isPaidPlanKey, type PaidPlanKey, PLANS } from "./constants";
import type { BillingInterval, PlanKey } from "./plan-catalog";

export const STRIPE_API_VERSION = "2026-05-27.dahlia";

// Bound a stalled Stripe call far below the billing outbox lease
// (DEFAULT_LEASE_SECONDS = 600s) so a hung request returns the row to the
// queue instead of holding it for the full lease. Worst case is roughly
// timeout * (1 + retries) plus backoff — well under the lease.
export const STRIPE_REQUEST_TIMEOUT_MS = 20_000;
export const STRIPE_MAX_NETWORK_RETRIES = 2;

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

export class BillingStripeConfigurationError extends Error {
  public readonly configKey: string;

  constructor(configKey: string) {
    super(`${configKey} is not configured`);
    this.name = "BillingStripeConfigurationError";
    this.configKey = configKey;
    Object.setPrototypeOf(this, BillingStripeConfigurationError.prototype);
  }
}

export const createBillingStripeClient = (
  config: BillingStripeConfig,
): BillingStripeClient => {
  let sdk: Stripe | null = null;

  const getSdk = (): Stripe => {
    if (!config.secretKey) {
      throw new BillingStripeConfigurationError("STRIPE_SECRET_KEY");
    }
    sdk ??= new Stripe(config.secretKey, {
      apiVersion: STRIPE_API_VERSION,
      timeout: STRIPE_REQUEST_TIMEOUT_MS,
      maxNetworkRetries: STRIPE_MAX_NETWORK_RETRIES,
      appInfo: {
        name: "runsheet-api",
      },
    });
    return sdk;
  };

  return {
    constructWebhookEvent: (rawBody, signature) => {
      if (!config.webhookSecret) {
        throw new BillingStripeConfigurationError("STRIPE_WEBHOOK_SECRET");
      }
      return getSdk().webhooks.constructEvent(
        rawBody,
        signature,
        config.webhookSecret,
      );
    },
    retrieveCustomer: async (customerId, options) => {
      const customer = await getSdk().customers.retrieve(
        customerId,
        toRetrieveParams(options),
      );
      if ("deleted" in customer && customer.deleted) {
        throw new Error("Stripe Customer is deleted");
      }
      return customer as Stripe.Customer;
    },
    retrieveSubscription: (subscriptionId, options) =>
      getSdk().subscriptions.retrieve(
        subscriptionId,
        toRetrieveParams(options),
      ),
    updateSubscriptionPrice: (input, options) =>
      getSdk().subscriptions.update(
        input.subscriptionId,
        {
          items: [{ id: input.subscriptionItemId, price: input.priceId }],
          proration_behavior: "always_invoice",
          billing_cycle_anchor: "now",
        },
        toSdkOptions(options),
      ),
    setSubscriptionCancelAtPeriodEnd: (input, options) =>
      getSdk().subscriptions.update(
        input.subscriptionId,
        { cancel_at_period_end: input.cancelAtPeriodEnd },
        toSdkOptions(options),
      ),
    createSubscriptionScheduleFromSubscription: async (input, options) => {
      const schedule = await getSdk().subscriptionSchedules.create(
        { from_subscription: input.subscriptionId },
        toSdkOptions(options),
      );
      return { id: schedule.id };
    },
    updateSubscriptionSchedule: async (input, options) => {
      const currentPeriodStart = Math.floor(
        input.currentPeriodStart.getTime() / 1000,
      );
      const currentPeriodEnd = Math.floor(
        input.currentPeriodEnd.getTime() / 1000,
      );
      const schedule = await getSdk().subscriptionSchedules.update(
        input.scheduleId,
        {
          phases: [
            {
              items: [
                { price: input.currentPriceId, quantity: input.quantity },
              ],
              start_date: currentPeriodStart,
              end_date: currentPeriodEnd,
            },
            {
              items: [{ price: input.targetPriceId, quantity: input.quantity }],
              start_date: currentPeriodEnd,
            },
          ],
          proration_behavior: "none",
        },
        toSdkOptions(options),
      );
      return { id: schedule.id };
    },
    createCustomer: async (input, options) => {
      const customer = await getSdk().customers.create(
        {
          email: input.email,
          metadata: input.metadata,
        },
        toSdkOptions(options),
      );
      return { id: customer.id };
    },
    createCheckoutSession: async (input, options) => {
      const session = await getSdk().checkout.sessions.create(
        {
          mode: "subscription",
          customer: input.customerId,
          line_items: [{ price: input.priceId, quantity: 1 }],
          success_url: input.successUrl,
          cancel_url: input.cancelUrl,
          metadata: input.metadata,
          client_reference_id: input.workspaceId,
        },
        toSdkOptions(options),
      );
      if (!session.url) {
        throw new Error("Stripe Checkout Session did not include a URL");
      }
      return { url: session.url };
    },
    createPortalSession: async (input, options) => {
      const session = await getSdk().billingPortal.sessions.create(
        {
          customer: input.customerId,
          return_url: input.returnUrl,
        },
        toSdkOptions(options),
      );
      return { url: session.url };
    },
    listInvoices: async (input) => {
      const page = await getSdk().invoices.list({
        customer: input.customerId,
        limit: input.limit,
        ...(input.startingAfter ? { starting_after: input.startingAfter } : {}),
      });
      return page.data.map(toBillingStripeInvoice);
    },
  };
};

const toSdkOptions = (
  options: BillingStripeRequestOptions | undefined,
): { idempotencyKey: string } | undefined =>
  options?.idempotencyKey
    ? { idempotencyKey: options.idempotencyKey }
    : undefined;

const toRetrieveParams = (
  options: BillingStripeRetrieveOptions | undefined,
): { expand: string[] } | undefined =>
  options?.expand ? { expand: options.expand } : undefined;

const toBillingStripeInvoice = (
  invoice: Stripe.Invoice,
): BillingStripeInvoice => ({
  stripeInvoiceId: invoice.id,
  amountDueCents: invoice.amount_due,
  currency: invoice.currency.toLowerCase(),
  status: invoice.status ?? "unknown",
  createdAt: new Date(invoice.created * 1000),
  hostedInvoiceUrl: invoice.hosted_invoice_url ?? null,
  invoicePdfUrl: invoice.invoice_pdf ?? null,
});

export const resolveStripePriceId = (
  config: BillingStripeConfig,
  planKey: PlanKey,
  interval: BillingInterval,
): string => {
  if (!isPaidPlanKey(planKey)) {
    throw new BillingStripeConfigurationError(`STRIPE_PRICE_${planKey}`);
  }

  const priceId = config.priceIds[planKey][interval];
  if (!priceId) {
    throw new BillingStripeConfigurationError(
      planKey === PLANS.PRO
        ? interval === "monthly"
          ? "STRIPE_PRICE_PRO_MONTHLY"
          : "STRIPE_PRICE_PRO_YEARLY"
        : interval === "monthly"
          ? "STRIPE_PRICE_SCALE_MONTHLY"
          : "STRIPE_PRICE_SCALE_YEARLY",
    );
  }
  return priceId;
};

export const isBillingStripeConfigurationError = (
  err: unknown,
): err is BillingStripeConfigurationError =>
  err instanceof BillingStripeConfigurationError;
