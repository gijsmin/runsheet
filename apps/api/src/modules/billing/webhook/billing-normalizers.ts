import type { BillingInterval } from "@runsheet/billing";
import {
  isFreePlan,
  isPaidPlanKey,
  type PaidPlanKey,
  PLANS,
} from "@runsheet/billing";
import { stripeTimestampToDate } from "@runsheet/billing/sync-billing-summary";
import type Stripe from "stripe";
import { getStripeObjectId } from "./stripe-objects";

export const coerceActivityPlanKey = (
  planKey: string,
): PaidPlanKey | typeof PLANS.FREE => {
  if (isPaidPlanKey(planKey) || isFreePlan(planKey)) {
    return planKey;
  }
  return PLANS.FREE;
};

export const coerceBillingInterval = (
  interval: string | null,
): BillingInterval | null =>
  interval === "monthly" || interval === "yearly" ? interval : null;

export const coerceEmailPlanKey = (planKey: string): PaidPlanKey | null =>
  isPaidPlanKey(planKey) ? planKey : null;

export const requireCurrentPeriodEnd = (
  value: Date | null,
  label: string,
): Date => {
  if (value) return value;
  throw new Error(`${label} current period end is missing`);
};

export const requireStripeObjectId = (
  value: unknown,
  label: string,
): string => {
  const id = getStripeObjectId(value);
  if (id) return id;
  throw new Error(`${label} is missing`);
};

export const getInvoiceNextPaymentAttemptAt = (
  invoice: Stripe.Invoice,
): Date | null =>
  stripeTimestampToDate(
    (invoice as Stripe.Invoice & { next_payment_attempt?: number | null })
      .next_payment_attempt ?? null,
  );

export const getInvoiceCustomerEmail = (
  invoice: Stripe.Invoice,
): string | null => {
  const email = (invoice as Stripe.Invoice & { customer_email?: string | null })
    .customer_email;
  return email ?? null;
};

export const isInvoicePaidOrClosed = (invoice: Stripe.Invoice): boolean => {
  const invoiceLike = invoice as Stripe.Invoice & {
    paid?: boolean | null;
    closed?: boolean | null;
  };
  return (
    invoiceLike.paid === true ||
    invoiceLike.closed === true ||
    invoice.status === "paid" ||
    invoice.status === "void" ||
    invoice.status === "uncollectible"
  );
};
