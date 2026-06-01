import { SYNC_BILLING_SUMMARY_ACTION } from "@runsheet/billing/actions";
import type { BillingSummarySyncReason } from "@runsheet/billing/sync-billing-summary";
import type { BillingActionOutbox, Repositories } from "@runsheet/database";

export type EnqueueSyncBillingSummaryInput = {
  workspaceId: string;
  reason: BillingSummarySyncReason;
  stripeSubscriptionId?: string | null;
};

/** Enqueues an idempotent background refresh of the safe billing summary snapshot. */
export const enqueueSyncBillingSummary = (
  repos: Repositories,
  input: EnqueueSyncBillingSummaryInput,
): Promise<BillingActionOutbox> =>
  repos.billingActionOutbox.createPending({
    workspaceId: input.workspaceId,
    actionType: SYNC_BILLING_SUMMARY_ACTION,
    payload: { reason: input.reason },
    stripeSubscriptionId: input.stripeSubscriptionId ?? null,
  });
