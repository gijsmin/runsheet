import {
  type BillingInterval,
  billingIntervalSchema,
  isPaidPlanKey,
  type PaidPlanKey,
  PLANS,
  planKeySchema,
} from "@runsheet/billing";
import type { BillingStripeConfig } from "@runsheet/billing/stripe-client";
import type { BillingSubscriptionStatus } from "@runsheet/database";
import type Stripe from "stripe";
import { env } from "@/app/config";

export type { PaidPlanKey } from "@runsheet/billing";

export type NormalizedStripeSubscription = {
  stripeSubscriptionId: string;
  stripeCustomerId: string;
  planKey: PaidPlanKey;
  billingInterval: BillingInterval;
  subscriptionStatus: BillingSubscriptionStatus;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
};

export type CheckoutSessionMetadata = {
  workspaceId: string;
  planKey: PaidPlanKey;
  interval: BillingInterval;
};

export type StripeSubscriptionItemSnapshot = {
  subscriptionItemId: string;
  priceId: string;
  quantity: number;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
};

type SubscriptionWithTopLevelPeriodEnd = Stripe.Subscription & {
  current_period_end?: number | null;
};

export const parseCheckoutSessionMetadata = (
  metadata: Stripe.Metadata | null | undefined,
): CheckoutSessionMetadata => {
  const workspaceId = metadata?.workspaceId?.trim();
  if (!workspaceId) {
    throw new Error("Stripe Checkout Session metadata.workspaceId is missing");
  }

  const planKey = planKeySchema.parse(metadata?.planKey);
  if (!isPaidPlanKey(planKey)) {
    throw new Error("Stripe Checkout Session metadata.planKey is invalid");
  }

  const interval = billingIntervalSchema.parse(metadata?.interval);
  return { workspaceId, planKey, interval };
};

export const normalizeStripeSubscription = (
  subscription: Stripe.Subscription,
  config: BillingStripeConfig = env.stripe,
): NormalizedStripeSubscription => {
  const stripeCustomerId = getStripeObjectId(subscription.customer);
  if (!stripeCustomerId) {
    throw new Error("Stripe Subscription customer is missing");
  }

  const primaryItem = getPrimarySubscriptionItemSnapshot(subscription);
  const { planKey, interval } = resolvePlanIntervalFromStripePriceId(
    primaryItem.priceId,
    config,
  );

  return {
    stripeSubscriptionId: subscription.id,
    stripeCustomerId,
    planKey,
    billingInterval: interval,
    subscriptionStatus: mapStripeSubscriptionStatus(subscription.status),
    currentPeriodEnd: primaryItem.currentPeriodEnd,
    cancelAtPeriodEnd: subscription.cancel_at_period_end,
  };
};

export const getPrimarySubscriptionItemSnapshot = (
  subscription: Stripe.Subscription,
): StripeSubscriptionItemSnapshot => {
  const primaryItem = subscription.items.data[0];
  if (!primaryItem?.id) {
    throw new Error("Stripe Subscription primary item is missing");
  }
  const priceId = primaryItem.price?.id;
  if (!priceId) {
    throw new Error("Stripe Subscription primary price is missing");
  }
  const currentPeriodStart = timestampToDate(primaryItem.current_period_start);
  const currentPeriodEnd = timestampToDate(
    primaryItem.current_period_end ??
      (subscription as SubscriptionWithTopLevelPeriodEnd).current_period_end ??
      null,
  );
  if (!currentPeriodStart || !currentPeriodEnd) {
    throw new Error("Stripe Subscription current period is missing");
  }

  return {
    subscriptionItemId: primaryItem.id,
    priceId,
    quantity: primaryItem.quantity ?? 1,
    currentPeriodStart,
    currentPeriodEnd,
  };
};

export const resolvePlanIntervalFromStripePriceId = (
  priceId: string,
  config: BillingStripeConfig = env.stripe,
): { planKey: PaidPlanKey; interval: BillingInterval } => {
  const candidates = [
    {
      priceId: config.priceIds.pro.monthly,
      planKey: PLANS.PRO,
      interval: "monthly",
    },
    {
      priceId: config.priceIds.pro.yearly,
      planKey: PLANS.PRO,
      interval: "yearly",
    },
    {
      priceId: config.priceIds.scale.monthly,
      planKey: PLANS.SCALE,
      interval: "monthly",
    },
    {
      priceId: config.priceIds.scale.yearly,
      planKey: PLANS.SCALE,
      interval: "yearly",
    },
  ] as const;

  const match = candidates.find((candidate) => candidate.priceId === priceId);
  if (!match) {
    throw new Error("Stripe Subscription price is not in the billing catalog");
  }
  return { planKey: match.planKey, interval: match.interval };
};

export const mapStripeSubscriptionStatus = (
  status: Stripe.Subscription.Status,
): BillingSubscriptionStatus => {
  switch (status) {
    case "trialing":
    case "active":
    case "past_due":
    case "canceled":
    case "unpaid":
    case "incomplete":
      return status;
    case "incomplete_expired":
      return "incomplete";
    case "paused":
      return "past_due";
  }
};

export const getStripeObjectId = (value: unknown): string | null => {
  if (typeof value === "string" && value.trim().length > 0) return value;
  if (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof (value as { id?: unknown }).id === "string" &&
    (value as { id: string }).id.trim().length > 0
  ) {
    return (value as { id: string }).id;
  }
  return null;
};

export const getInvoiceSubscriptionId = (
  invoice: Stripe.Invoice,
): string | null => {
  const invoiceLike = invoice as Stripe.Invoice & {
    subscription?: unknown;
    parent?: {
      subscription_details?: {
        subscription?: unknown;
      } | null;
    } | null;
  };
  return (
    getStripeObjectId(invoiceLike.subscription) ??
    getStripeObjectId(invoiceLike.parent?.subscription_details?.subscription)
  );
};

const timestampToDate = (timestamp: number | null): Date | null =>
  typeof timestamp === "number" ? new Date(timestamp * 1000) : null;
