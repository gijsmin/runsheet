import type { BillingActionOutbox } from "@runsheet/database";
import type { Logger } from "@runsheet/observability";
import {
  type BillingSummarySyncReason,
  syncWorkspaceBillingSummaryFromStripe,
} from "../../sync-billing-summary";
import type { BillingActionOutboxWorkerContext } from "../shared";
import type { BillingOutboxHandlerResult } from "./cancel-subscription-at-period-end";

export type SyncBillingSummaryHandlerContext = Pick<
  BillingActionOutboxWorkerContext,
  "billingStripe" | "repos"
>;

const allowedReasons = new Set<BillingSummarySyncReason>([
  "checkout_session_completed",
  "customer_subscription_created",
  "customer_subscription_updated",
  "customer_updated",
  "payment_method_attached",
  "payment_method_automatically_updated",
  "payment_method_detached",
  "backfill",
  "portal_return",
  "manual_refresh",
]);

/** Processes a billing outbox action that refreshes the safe Stripe summary snapshot. */
export const handleSyncBillingSummary = async (
  ctx: SyncBillingSummaryHandlerContext,
  row: BillingActionOutbox,
  logger: Logger,
): Promise<BillingOutboxHandlerResult> => {
  await syncWorkspaceBillingSummaryFromStripe(
    {
      stripe: ctx.billingStripe,
      repos: ctx.repos,
      logger,
    },
    {
      workspaceId: row.workspaceId,
      stripeSubscriptionId: row.stripeSubscriptionId,
      reason: parseReason(row.payload.reason),
    },
  );
  return {};
};

const parseReason = (value: unknown): BillingSummarySyncReason =>
  typeof value === "string" &&
  allowedReasons.has(value as BillingSummarySyncReason)
    ? (value as BillingSummarySyncReason)
    : "manual_refresh";
