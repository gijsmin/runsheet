import type Stripe from "stripe";
import { toRetrieveParams, toSdkOptions } from "./config";
import type { BillingStripeSdkGetter } from "./sdk";
import type {
  BillingStripeRequestOptions,
  BillingStripeRetrieveOptions,
  CreateStripeSubscriptionScheduleInput,
  SetStripeSubscriptionCancelAtPeriodEndInput,
  UpdateStripeSubscriptionPriceInput,
  UpdateStripeSubscriptionScheduleInput,
} from "./types";

export const createStripeSubscriptionClient = (
  getSdk: BillingStripeSdkGetter,
) => ({
  retrieveSubscription: (
    subscriptionId: string,
    options?: BillingStripeRetrieveOptions,
  ): Promise<Stripe.Subscription> =>
    getSdk().subscriptions.retrieve(
      subscriptionId,
      toRetrieveParams(options),
    ),

  updateSubscriptionPrice: (
    input: UpdateStripeSubscriptionPriceInput,
    options?: BillingStripeRequestOptions,
  ): Promise<Stripe.Subscription> =>
    getSdk().subscriptions.update(
      input.subscriptionId,
      {
        items: [{ id: input.subscriptionItemId, price: input.priceId }],
        proration_behavior: "always_invoice",
        billing_cycle_anchor: "now",
      },
      toSdkOptions(options),
    ),

  setSubscriptionCancelAtPeriodEnd: (
    input: SetStripeSubscriptionCancelAtPeriodEndInput,
    options?: BillingStripeRequestOptions,
  ): Promise<Stripe.Subscription> =>
    getSdk().subscriptions.update(
      input.subscriptionId,
      { cancel_at_period_end: input.cancelAtPeriodEnd },
      toSdkOptions(options),
    ),

  createSubscriptionScheduleFromSubscription: async (
    input: CreateStripeSubscriptionScheduleInput,
    options?: BillingStripeRequestOptions,
  ): Promise<{ id: string }> => {
    const schedule = await getSdk().subscriptionSchedules.create(
      { from_subscription: input.subscriptionId },
      toSdkOptions(options),
    );
    return { id: schedule.id };
  },

  updateSubscriptionSchedule: async (
    input: UpdateStripeSubscriptionScheduleInput,
    options?: BillingStripeRequestOptions,
  ): Promise<{ id: string }> => {
    const currentPeriodStart = Math.floor(
      input.currentPeriodStart.getTime() / 1000,
    );
    const currentPeriodEnd = Math.floor(input.currentPeriodEnd.getTime() / 1000);
    const schedule = await getSdk().subscriptionSchedules.update(
      input.scheduleId,
      {
        phases: [
          {
            items: [{ price: input.currentPriceId, quantity: input.quantity }],
            start_date: currentPeriodStart,
            end_date: currentPeriodEnd,
          },
          {
            items: [{ price: input.targetPriceId, quantity: input.quantity }],
            start_date: currentPeriodEnd,
          },
        ],
        proration_behavior: "none",
      },
      toSdkOptions(options),
    );
    return { id: schedule.id };
  },
});
