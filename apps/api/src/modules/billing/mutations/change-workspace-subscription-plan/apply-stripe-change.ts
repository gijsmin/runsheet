import { resolveStripePriceId } from "@runsheet/billing/stripe-client";
import { env } from "@/app/config";
import type { GraphQLContext } from "@/core/graphql/context";
import { buildBillingIdempotencyKey } from "../../helpers/idempotency";
import {
  getPrimarySubscriptionItemSnapshot,
  getStripeObjectId,
  normalizeStripeSubscription,
} from "../../webhook/stripe-objects";
import type {
  AppliedStripeChange,
  ChangePlanTarget,
  ProceedingChange,
} from "./types";

export const applySubscriptionPlanStripeChange = async (
  ctx: GraphQLContext,
  args: {
    workspaceId: string;
    intent: ProceedingChange;
  } & ChangePlanTarget,
): Promise<AppliedStripeChange> => {
  const subscription = await ctx.billingStripe.retrieveSubscription(
    args.intent.subscriptionId,
  );
  const item = getPrimarySubscriptionItemSnapshot(subscription);
  const targetPriceId = resolveStripePriceId(
    env.stripe,
    args.targetPlanKey,
    args.targetInterval,
  );

  if (args.intent.immediate) {
    const updatedSubscription = await ctx.billingStripe.updateSubscriptionPrice(
      {
        subscriptionId: args.intent.subscriptionId,
        subscriptionItemId: item.subscriptionItemId,
        priceId: targetPriceId,
      },
      {
        idempotencyKey: buildBillingIdempotencyKey(
          "update-subscription-price",
          args.workspaceId,
          args.intent.subscriptionId,
          targetPriceId,
        ),
      },
    );
    return {
      kind: "immediate",
      normalized: normalizeStripeSubscription(updatedSubscription),
    };
  }

  const scheduleId =
    args.intent.scheduleIdFromBilling ??
    getStripeObjectId(subscription.schedule) ??
    (
      await ctx.billingStripe.createSubscriptionScheduleFromSubscription(
        { subscriptionId: args.intent.subscriptionId },
        {
          idempotencyKey: buildBillingIdempotencyKey(
            "schedule-create",
            args.workspaceId,
            args.intent.subscriptionId,
          ),
        },
      )
    ).id;
  const schedule = await ctx.billingStripe.updateSubscriptionSchedule(
    {
      scheduleId,
      currentPriceId: item.priceId,
      targetPriceId,
      currentPeriodStart: item.currentPeriodStart,
      currentPeriodEnd: item.currentPeriodEnd,
      quantity: item.quantity,
    },
    {
      idempotencyKey: buildBillingIdempotencyKey(
        "schedule-update",
        args.workspaceId,
        scheduleId,
        targetPriceId,
        String(Math.floor(item.currentPeriodEnd.getTime() / 1000)),
      ),
    },
  );
  return {
    kind: "scheduled",
    scheduleId: schedule.id,
    effectiveAt: item.currentPeriodEnd,
  };
};
