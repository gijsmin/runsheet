import type { BillingStripeClient } from "@runsheet/billing/stripe-client";
import type { Repositories, WorkspaceBilling } from "@runsheet/database";
import type { Logger } from "@runsheet/observability";
import { logger as defaultLogger } from "@runsheet/observability";
import type Stripe from "stripe";

export type BillingSummarySyncReason =
  | "checkout_session_completed"
  | "customer_subscription_created"
  | "customer_subscription_updated"
  | "customer_updated"
  | "payment_method_attached"
  | "payment_method_automatically_updated"
  | "payment_method_detached"
  | "backfill"
  | "portal_return"
  | "manual_refresh";

export type SafePaymentSummary = {
  brand: string;
  last4: string;
  expMonth: number | null;
  expYear: number | null;
};

export type SyncWorkspaceBillingSummaryDeps = {
  stripe: Pick<
    BillingStripeClient,
    "retrieveCustomer" | "retrieveSubscription"
  >;
  repos: Pick<Repositories, "workspaceBilling">;
  logger?: Logger;
};

export type SyncWorkspaceBillingSummaryInput = {
  workspaceId?: string;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string | null;
  reason: BillingSummarySyncReason;
};

/** Synchronizes the safe persisted billing summary from Stripe expansions. */
export const syncWorkspaceBillingSummaryFromStripe = async (
  deps: SyncWorkspaceBillingSummaryDeps,
  input: SyncWorkspaceBillingSummaryInput,
): Promise<void> => {
  const log = deps.logger ?? defaultLogger;
  const billing = await resolveBillingRow(deps.repos, input);
  if (!billing) {
    log.info({
      reason: input.reason,
      msg: "billing.summary.sync.no_billing_row",
    });
    return;
  }
  if (!billing.stripeCustomerId) {
    log.info({
      workspace_id: billing.workspaceId,
      reason: input.reason,
      msg: "billing.summary.sync.no_customer",
    });
    return;
  }

  const workspaceId = billing.workspaceId;
  const expectedStripeCustomerId = billing.stripeCustomerId;
  const expectedStripeSubscriptionId = billing.stripeSubscriptionId;

  const [customer, subscription] = await Promise.all([
    deps.stripe.retrieveCustomer(expectedStripeCustomerId, {
      expand: ["invoice_settings.default_payment_method"],
    }),
    expectedStripeSubscriptionId
      ? deps.stripe.retrieveSubscription(expectedStripeSubscriptionId, {
          expand: ["default_payment_method", "latest_invoice"],
        })
      : Promise.resolve(null),
  ]);

  const subscriptionPaymentMethod =
    extractSafePaymentMethodSummaryFromPaymentMethod(
      extractExpandedPaymentMethod(subscription?.default_payment_method),
    );
  const customerPaymentMethod =
    extractSafePaymentMethodSummaryFromPaymentMethod(
      extractExpandedPaymentMethod(
        customer.invoice_settings?.default_payment_method,
      ),
    );
  const paymentMethod = subscriptionPaymentMethod ?? customerPaymentMethod;
  const paymentMethodSource = subscriptionPaymentMethod
    ? "subscription_default"
    : customerPaymentMethod
      ? "customer_default"
      : "none";
  const nextPaymentAttemptAt = stripeTimestampToDate(
    extractExpandedInvoice(subscription?.latest_invoice)
      ?.next_payment_attempt ?? null,
  );
  const billingEmail = normalizeEmail(customer.email);

  const updated = await deps.repos.workspaceBilling.updateBillingSummary({
    workspaceId,
    expectedStripeCustomerId,
    expectedStripeSubscriptionId,
    ...(billingEmail ? { billingEmail } : {}),
    ...(paymentMethod ? { paymentMethod } : {}),
    nextPaymentAttemptAt,
    syncedAt: new Date(),
  });

  if (!updated) {
    log.warn({
      workspace_id: workspaceId,
      reason: input.reason,
      msg: "billing.summary.sync.stale_write",
    });
    return;
  }

  log.info({
    workspace_id: workspaceId,
    reason: input.reason,
    had_payment_method: Boolean(paymentMethod),
    had_email: Boolean(billingEmail),
    payment_method_source: paymentMethodSource,
    msg: "billing.summary.synced",
  });
};

export const extractExpandedCustomer = (
  value: unknown,
): Stripe.Customer | null =>
  isStripeObject(value, "customer") &&
  typeof value === "object" &&
  value !== null &&
  !("deleted" in value)
    ? (value as Stripe.Customer)
    : null;

export const extractExpandedSubscription = (
  value: unknown,
): Stripe.Subscription | null =>
  isStripeObject(value, "subscription") ? (value as Stripe.Subscription) : null;

export const extractExpandedPaymentMethod = (
  value: unknown,
): Stripe.PaymentMethod | null =>
  isStripeObject(value, "payment_method")
    ? (value as Stripe.PaymentMethod)
    : null;

export const extractExpandedInvoice = (
  value: unknown,
): Stripe.Invoice | null =>
  isStripeObject(value, "invoice") ? (value as Stripe.Invoice) : null;

export const extractSafePaymentMethodSummaryFromPaymentMethod = (
  paymentMethod: Stripe.PaymentMethod | null | undefined,
): SafePaymentSummary | null => {
  if (paymentMethod?.type !== "card") return null;
  return extractSafeCardSummary({
    brand: paymentMethod.card?.brand,
    last4: paymentMethod.card?.last4,
    expMonth: paymentMethod.card?.exp_month,
    expYear: paymentMethod.card?.exp_year,
  });
};

export const extractSafePaymentMethodSummaryFromCharge = (
  charge: Stripe.Charge,
): SafePaymentSummary | null => {
  const details = charge.payment_method_details;
  if (details?.type !== "card") return null;
  const card = details.card;
  return extractSafeCardSummary({
    brand: card?.brand,
    last4: card?.last4,
    expMonth: card?.exp_month,
    expYear: card?.exp_year,
  });
};

export const stripeTimestampToDate = (
  timestamp: number | null | undefined,
): Date | null =>
  typeof timestamp === "number" ? new Date(timestamp * 1000) : null;

const resolveBillingRow = (
  repos: Pick<Repositories, "workspaceBilling">,
  input: SyncWorkspaceBillingSummaryInput,
): Promise<WorkspaceBilling | null> => {
  if (input.workspaceId) {
    return repos.workspaceBilling.findByWorkspaceId(input.workspaceId);
  }
  if (input.stripeSubscriptionId) {
    return repos.workspaceBilling.findByStripeSubscriptionId(
      input.stripeSubscriptionId,
    );
  }
  if (input.stripeCustomerId) {
    return repos.workspaceBilling.findByStripeCustomerId(
      input.stripeCustomerId,
    );
  }
  return Promise.resolve(null);
};

const isStripeObject = (value: unknown, object: string): boolean =>
  typeof value === "object" &&
  value !== null &&
  "object" in value &&
  (value as { object?: unknown }).object === object;

const extractSafeCardSummary = (input: {
  brand: unknown;
  last4: unknown;
  expMonth: unknown;
  expYear: unknown;
}): SafePaymentSummary | null => {
  const brand = typeof input.brand === "string" ? input.brand.trim() : "";
  const last4 = typeof input.last4 === "string" ? input.last4.trim() : "";
  if (!brand || !last4) return null;
  return {
    brand,
    last4,
    expMonth: typeof input.expMonth === "number" ? input.expMonth : null,
    expYear: typeof input.expYear === "number" ? input.expYear : null,
  };
};

// Deliberately preserves case (unlike @runsheet/auth's normalizeEmail): the
// value mirrors Stripe's customer email for display/sync, never for lookups.
const normalizeEmail = (email: string | null | undefined): string | null =>
  email?.trim() || null;
