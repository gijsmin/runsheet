export const billingPlanKeyValues = [
  "free",
  "pro",
  "scale",
  "enterprise",
] as const;
export type BillingPlanKey = (typeof billingPlanKeyValues)[number];

export const billingIntervalValues = ["monthly", "yearly"] as const;
export type BillingInterval = (typeof billingIntervalValues)[number];

export const billingSubscriptionStatusValues = [
  "free",
  "trialing",
  "active",
  "past_due",
  "canceled",
  "unpaid",
  "incomplete",
] as const;
export type BillingSubscriptionStatus =
  (typeof billingSubscriptionStatusValues)[number];

export const stripeEventProcessingStatusValues = [
  "pending",
  "processed",
  "failed",
] as const;
export type StripeEventProcessingStatus =
  (typeof stripeEventProcessingStatusValues)[number];

export const billingActionOutboxStatusValues = [
  "pending",
  "processing",
  "processed",
  "failed",
  "exhausted",
] as const;
export type BillingActionOutboxStatus =
  (typeof billingActionOutboxStatusValues)[number];
