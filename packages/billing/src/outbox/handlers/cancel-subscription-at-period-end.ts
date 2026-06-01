import type { BillingActionOutbox } from "@runsheet/database";
import type { Logger } from "@runsheet/observability";
import type Stripe from "stripe";
import type { BillingActionOutboxWorkerContext } from "../shared";

export type BillingOutboxHandlerContext = Pick<
  BillingActionOutboxWorkerContext,
  "billingStripe" | "repos"
>;

export type BillingOutboxHandlerResult = {
  noOpReason?: string;
};

/** Processes a deactivation-produced cancel-at-period-end Stripe action. */
export const handleCancelSubscriptionAtPeriodEnd = async (
  ctx: BillingOutboxHandlerContext,
  row: BillingActionOutbox,
  logger: Logger,
): Promise<BillingOutboxHandlerResult> => {
  if (!row.stripeSubscriptionId) {
    logNoOp(logger, row, "outbox_subscription_missing");
    return { noOpReason: "outbox_subscription_missing" };
  }

  const billing = await ctx.repos.workspaceBilling.findByWorkspaceId(
    row.workspaceId,
  );
  if (!billing?.stripeSubscriptionId) {
    logNoOp(logger, row, "workspace_subscription_missing");
    return { noOpReason: "workspace_subscription_missing" };
  }
  if (billing.stripeSubscriptionId !== row.stripeSubscriptionId) {
    logNoOp(logger, row, "workspace_subscription_changed");
    return { noOpReason: "workspace_subscription_changed" };
  }
  if (billing.cancelAtPeriodEnd) {
    logNoOp(logger, row, "already_canceling");
    return { noOpReason: "already_canceling" };
  }

  let subscription: Stripe.Subscription;
  try {
    subscription = await ctx.billingStripe.setSubscriptionCancelAtPeriodEnd(
      {
        subscriptionId: row.stripeSubscriptionId,
        cancelAtPeriodEnd: true,
      },
      // Stable key so a retried row never double-applies the Stripe mutation.
      { idempotencyKey: `billing:cancel-at-period-end:${row.id}` },
    );
  } catch (err) {
    if (isStripeMissingSubscriptionError(err)) {
      logNoOp(logger, row, "stripe_subscription_missing");
      return { noOpReason: "stripe_subscription_missing" };
    }
    throw err;
  }

  await ctx.repos.workspaceBilling.setCancelAtPeriodEndFromStripe({
    workspaceId: row.workspaceId,
    cancelAtPeriodEnd: true,
    currentPeriodEnd: getSubscriptionCurrentPeriodEnd(subscription),
  });

  return {};
};

const logNoOp = (
  logger: Logger,
  row: BillingActionOutbox,
  reason: string,
): void => {
  logger.info({
    outbox_id: row.id,
    workspace_id: row.workspaceId,
    action_type: row.actionType,
    reason,
    msg: "billing.outbox.noop",
  });
};

const isStripeMissingSubscriptionError = (err: unknown): boolean => {
  if (!err || typeof err !== "object") return false;
  const candidate = err as {
    code?: unknown;
    message?: unknown;
    param?: unknown;
    type?: unknown;
  };
  return (
    candidate.code === "resource_missing" &&
    (candidate.param === "subscription" ||
      /subscription/i.test(String(candidate.message ?? "")) ||
      candidate.type === "StripeInvalidRequestError")
  );
};

const getSubscriptionCurrentPeriodEnd = (
  subscription: Stripe.Subscription,
): Date | null => {
  const subscriptionLike = subscription as unknown as {
    current_period_end?: number | null;
    items?: {
      data?: Array<{
        current_period_end?: number | null;
      }>;
    };
  };
  const currentPeriodEnd =
    subscriptionLike.items?.data?.[0]?.current_period_end ??
    subscriptionLike.current_period_end;
  return typeof currentPeriodEnd === "number"
    ? new Date(currentPeriodEnd * 1000)
    : null;
};
