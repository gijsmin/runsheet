import type { BillingActionOutbox } from "@runsheet/database";
import type { Logger } from "@runsheet/observability";
import {
  CANCEL_SUBSCRIPTION_AT_PERIOD_END_ACTION,
  SYNC_BILLING_SUMMARY_ACTION,
} from "../actions";
import { handleCancelSubscriptionAtPeriodEnd } from "./handlers/cancel-subscription-at-period-end";
import { handleSyncBillingSummary } from "./handlers/sync-billing-summary";
import type { BillingActionOutboxWorkerContext } from "./shared";

export const dispatchOutboxAction = (
  ctx: BillingActionOutboxWorkerContext,
  row: BillingActionOutbox,
  log: Logger,
) => {
  if (row.actionType === CANCEL_SUBSCRIPTION_AT_PERIOD_END_ACTION) {
    return handleCancelSubscriptionAtPeriodEnd(ctx, row, log);
  }
  if (row.actionType === SYNC_BILLING_SUMMARY_ACTION) {
    return handleSyncBillingSummary(ctx, row, log);
  }
  throw new Error(`Unsupported billing outbox action: ${row.actionType}`);
};
