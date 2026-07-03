import type Stripe from "stripe";
import { BillingStripeConfigurationError } from "./stripe-client/config";
import { createBillingStripeSdkGetter } from "./stripe-client/sdk";
import type {
  BillingStripeClient,
  BillingStripeConfig,
  BillingStripeInvoice,
  BillingStripeRequestOptions,
  BillingStripeRetrieveOptions,
  CreateBillingStripeCheckoutSessionInput,
  CreateBillingStripeCustomerInput,
  CreateBillingStripePortalSessionInput,
  CreateStripeSubscriptionScheduleInput,
  ListBillingStripeInvoicesInput,
  SetStripeSubscriptionCancelAtPeriodEndInput,
  UpdateStripeSubscriptionPriceInput,
  UpdateStripeSubscriptionScheduleInput,
} from "./stripe-client/types";

export {
  BillingStripeConfigurationError,
  isBillingStripeConfigurationError,
  resolveStripePriceId,
  STRIPE_API_VERSION,
  STRIPE_MAX_NETWORK_RETRIES,
  STRIPE_REQUEST_TIMEOUT_MS,
} from "./stripe-client/config";
export type {
  BillingStripeClient,
  BillingStripeConfig,
  BillingStripeInvoice,
  BillingStripePriceConfig,
  BillingStripeRequestOptions,
  BillingStripeRetrieveOptions,
  CreateBillingStripeCheckoutSessionInput,
  CreateBillingStripeCustomerInput,
  CreateBillingStripePortalSessionInput,
  CreateStripeSubscriptionScheduleInput,
  ListBillingStripeInvoicesInput,
  SetStripeSubscriptionCancelAtPeriodEndInput,
  UpdateStripeSubscriptionPriceInput,
  UpdateStripeSubscriptionScheduleInput,
} from "./stripe-client/types";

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

export const createBillingStripeClient = (
  config: BillingStripeConfig,
): BillingStripeClient => {
  const getSdk = createBillingStripeSdkGetter(config);
  return {
    // Webhooks
    constructWebhookEvent: (rawBody: Buffer, signature: string) => {
      if (!config.webhookSecret) {
        throw new BillingStripeConfigurationError("STRIPE_WEBHOOK_SECRET");
      }
      return getSdk().webhooks.constructEvent(
        rawBody,
        signature,
        config.webhookSecret,
      );
    },

    // Customers
    retrieveCustomer: async (
      customerId: string,
      options?: BillingStripeRetrieveOptions,
    ): Promise<Stripe.Customer> => {
      const customer = await getSdk().customers.retrieve(
        customerId,
        options?.expand ? { expand: options.expand } : undefined,
      );
      if ("deleted" in customer && customer.deleted) {
        throw new Error("Stripe Customer is deleted");
      }
      return customer as Stripe.Customer;
    },

    createCustomer: async (
      input: CreateBillingStripeCustomerInput,
      options?: BillingStripeRequestOptions,
    ): Promise<{ id: string }> => {
      const customer = await getSdk().customers.create(
        {
          email: input.email,
          metadata: input.metadata,
        },
        options?.idempotencyKey
          ? { idempotencyKey: options.idempotencyKey }
          : undefined,
      );
      return { id: customer.id };
    },

    // Subscriptions
    retrieveSubscription: (
      subscriptionId: string,
      options?: BillingStripeRetrieveOptions,
    ): Promise<Stripe.Subscription> =>
      getSdk().subscriptions.retrieve(
        subscriptionId,
        options?.expand ? { expand: options.expand } : undefined,
      ),

    updateSubscriptionPrice: (
      input: UpdateStripeSubscriptionPriceInput,
      options?: BillingStripeRequestOptions,
    ): Promise<Stripe.Subscription> =>
      getSdk().subscriptions.update(
        input.subscriptionId,
        {
          items: [{ id: input.subscriptionItemId, price: input.priceId }],
          proration_behavior: "always_invoice",
          billing_cycle_anchor: "now",
        },
        options?.idempotencyKey
          ? { idempotencyKey: options.idempotencyKey }
          : undefined,
      ),

    setSubscriptionCancelAtPeriodEnd: (
      input: SetStripeSubscriptionCancelAtPeriodEndInput,
      options?: BillingStripeRequestOptions,
    ): Promise<Stripe.Subscription> =>
      getSdk().subscriptions.update(
        input.subscriptionId,
        { cancel_at_period_end: input.cancelAtPeriodEnd },
        options?.idempotencyKey
          ? { idempotencyKey: options.idempotencyKey }
          : undefined,
      ),

    createSubscriptionScheduleFromSubscription: async (
      input: CreateStripeSubscriptionScheduleInput,
      options?: BillingStripeRequestOptions,
    ): Promise<{ id: string }> => {
      const schedule = await getSdk().subscriptionSchedules.create(
        { from_subscription: input.subscriptionId },
        options?.idempotencyKey
          ? { idempotencyKey: options.idempotencyKey }
          : undefined,
      );
      return { id: schedule.id };
    },

    updateSubscriptionSchedule: async (
      input: UpdateStripeSubscriptionScheduleInput,
      options?: BillingStripeRequestOptions,
    ): Promise<{ id: string }> => {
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
        options?.idempotencyKey
          ? { idempotencyKey: options.idempotencyKey }
          : undefined,
      );
      return { id: schedule.id };
    },

    // Checkout
    createCheckoutSession: async (
      input: CreateBillingStripeCheckoutSessionInput,
      options?: BillingStripeRequestOptions,
    ): Promise<{ url: string }> => {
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
        options?.idempotencyKey
          ? { idempotencyKey: options.idempotencyKey }
          : undefined,
      );
      if (!session.url) {
        throw new Error("Stripe Checkout Session did not include a URL");
      }
      return { url: session.url };
    },

    // Portal
    createPortalSession: async (
      input: CreateBillingStripePortalSessionInput,
      options?: BillingStripeRequestOptions,
    ): Promise<{ url: string }> => {
      const session = await getSdk().billingPortal.sessions.create(
        {
          customer: input.customerId,
          return_url: input.returnUrl,
        },
        options?.idempotencyKey
          ? { idempotencyKey: options.idempotencyKey }
          : undefined,
      );
      return { url: session.url };
    },

    // Invoices
    listInvoices: async (
      input: ListBillingStripeInvoicesInput,
    ): Promise<BillingStripeInvoice[]> => {
      const page = await getSdk().invoices.list({
        customer: input.customerId,
        limit: input.limit,
        ...(input.startingAfter ? { starting_after: input.startingAfter } : {}),
      });
      return page.data.map(toBillingStripeInvoice);
    },
  };
};
