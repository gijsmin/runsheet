import type { BillingStripeConfig } from "@runsheet/billing/stripe-client";
import { describe, expect, it } from "vitest";
import {
  mapStripeSubscriptionStatus,
  normalizeStripeSubscription,
  parseCheckoutSessionMetadata,
  resolvePlanIntervalFromStripePriceId,
} from "./stripe-objects";

const config: BillingStripeConfig = {
  secretKey: "sk_test_unit",
  webhookSecret: "whsec_unit",
  priceIds: {
    pro: {
      monthly: "price_pro_monthly",
      yearly: "price_pro_yearly",
    },
    scale: {
      monthly: "price_scale_monthly",
      yearly: "price_scale_yearly",
    },
  },
};

describe("Stripe webhook object parsing", () => {
  it("maps configured Stripe prices to paid plan keys and intervals", () => {
    expect(
      resolvePlanIntervalFromStripePriceId("price_pro_monthly", config),
    ).toEqual({
      planKey: "pro",
      interval: "monthly",
    });
    expect(
      resolvePlanIntervalFromStripePriceId("price_pro_yearly", config),
    ).toEqual({
      planKey: "pro",
      interval: "yearly",
    });
    expect(
      resolvePlanIntervalFromStripePriceId("price_scale_monthly", config),
    ).toEqual({
      planKey: "scale",
      interval: "monthly",
    });
    expect(
      resolvePlanIntervalFromStripePriceId("price_scale_yearly", config),
    ).toEqual({
      planKey: "scale",
      interval: "yearly",
    });
    expect(() =>
      resolvePlanIntervalFromStripePriceId("price_free", config),
    ).toThrow("Stripe Subscription price is not in the billing catalog");
  });

  it("validates Checkout metadata for paid self-service targets only", () => {
    expect(
      parseCheckoutSessionMetadata({
        workspaceId: "workspace-1",
        planKey: "pro",
        interval: "yearly",
      }),
    ).toEqual({
      workspaceId: "workspace-1",
      planKey: "pro",
      interval: "yearly",
    });
    expect(() =>
      parseCheckoutSessionMetadata({
        workspaceId: "workspace-1",
        planKey: "free",
        interval: "monthly",
      }),
    ).toThrow("Stripe Checkout Session metadata.planKey is invalid");
    expect(() =>
      parseCheckoutSessionMetadata({
        workspaceId: "workspace-1",
        planKey: "enterprise",
        interval: "yearly",
      }),
    ).toThrow("Stripe Checkout Session metadata.planKey is invalid");
  });

  it("normalizes a Stripe subscription into local billing state", () => {
    const normalized = normalizeStripeSubscription(
      {
        id: "sub_unit",
        customer: "cus_unit",
        status: "active",
        cancel_at_period_end: true,
        items: {
          data: [
            {
              id: "si_unit",
              current_period_start: 1_777_321_600,
              current_period_end: 1_780_000_000,
              price: { id: "price_scale_monthly" },
            },
          ],
        },
      } as never,
      config,
    );

    expect(normalized).toEqual({
      stripeSubscriptionId: "sub_unit",
      stripeCustomerId: "cus_unit",
      planKey: "scale",
      billingInterval: "monthly",
      subscriptionStatus: "active",
      currentPeriodEnd: new Date(1_780_000_000 * 1000),
      cancelAtPeriodEnd: true,
    });
  });

  it("maps unsupported Stripe terminal statuses conservatively", () => {
    expect(mapStripeSubscriptionStatus("incomplete_expired")).toBe(
      "incomplete",
    );
    expect(mapStripeSubscriptionStatus("paused")).toBe("past_due");
  });
});
