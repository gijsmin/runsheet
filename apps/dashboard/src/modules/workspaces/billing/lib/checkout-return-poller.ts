import type { SubscriptionStatus } from "@/modules/workspaces/billing/lib/format-status-label";

/**
 * Pure state machine driving the billing-success pending-webhook view.
 * The hook owns the timer; this reducer decides what to do on each refetch
 * observation and on a manual Refresh click.
 */

export const POLL_INTERVAL_MS = 2000;
export const MAX_ATTEMPTS = 30;

type CheckoutPollerStatus = "polling" | "done" | "timeout";

export type CheckoutPollerState = {
  status: CheckoutPollerStatus;
  attempts: number;
};

export type CheckoutPollerAction =
  | { type: "observe"; subscriptionStatus: SubscriptionStatus }
  | { type: "manualRefresh" };

export const checkoutPollerInitial = (): CheckoutPollerState => ({
  status: "polling",
  attempts: 0,
});

export const checkoutPollerReducer = (
  state: CheckoutPollerState,
  action: CheckoutPollerAction,
): CheckoutPollerState => {
  if (action.type === "manualRefresh") {
    if (state.status === "done") return state;
    return { status: "polling", attempts: 0 };
  }

  if (state.status !== "polling") return state;

  if (action.subscriptionStatus !== "FREE") {
    return { status: "done", attempts: state.attempts };
  }

  const attempts = state.attempts + 1;
  if (attempts >= MAX_ATTEMPTS) {
    return { status: "timeout", attempts };
  }
  return { status: "polling", attempts };
};
