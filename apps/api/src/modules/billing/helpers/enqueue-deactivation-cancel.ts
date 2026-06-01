import { CANCEL_SUBSCRIPTION_AT_PERIOD_END_ACTION } from "@runsheet/billing/actions";
import type { BillingActionOutbox, Repositories } from "@runsheet/database";

/** Enqueues the post-commit Stripe cancellation action for workspace deactivation. */
export const enqueueDeactivationSubscriptionCancel = async (
  repos: Repositories,
  workspaceId: string,
): Promise<BillingActionOutbox | null> => {
  const billing =
    await repos.workspaceBilling.findByWorkspaceIdForUpdate(workspaceId);
  if (!billing?.stripeSubscriptionId || billing.cancelAtPeriodEnd) {
    return null;
  }

  const existing =
    await repos.billingActionOutbox.findActiveByWorkspaceAndAction({
      workspaceId,
      actionType: CANCEL_SUBSCRIPTION_AT_PERIOD_END_ACTION,
    });
  if (existing) return existing;

  return repos.billingActionOutbox.createPending({
    workspaceId,
    actionType: CANCEL_SUBSCRIPTION_AT_PERIOD_END_ACTION,
    payload: {},
    stripeSubscriptionId: billing.stripeSubscriptionId,
  });
};
