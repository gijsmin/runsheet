/** Billing outbox action that schedules an existing Stripe subscription cancellation. */
export const CANCEL_SUBSCRIPTION_AT_PERIOD_END_ACTION =
  "cancel_subscription_at_period_end" as const;

/** Billing outbox action that refreshes safe display-only billing summary fields. */
export const SYNC_BILLING_SUMMARY_ACTION = "sync_billing_summary" as const;

export type BillingOutboxActionType =
  | typeof CANCEL_SUBSCRIPTION_AT_PERIOD_END_ACTION
  | typeof SYNC_BILLING_SUMMARY_ACTION;
