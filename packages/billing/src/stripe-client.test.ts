import { describe, expect, it } from "vitest";
import {
  type BillingStripeConfig,
  createBillingStripeClient,
  resolveStripePriceId,
  STRIPE_API_VERSION,
} from "./stripe-client";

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

describe("Billing Stripe client", () => {
  it("pins the Stripe API version selected with the installed SDK", () => {
    expect(STRIPE_API_VERSION).toBe("2026-06-24.dahlia");
  });

  it("resolves Pro and Scale price ids for monthly and yearly intervals", () => {
    expect(resolveStripePriceId(config, "pro", "monthly")).toBe(
      "price_pro_monthly",
    );
    expect(resolveStripePriceId(config, "pro", "yearly")).toBe(
      "price_pro_yearly",
    );
    expect(resolveStripePriceId(config, "scale", "monthly")).toBe(
      "price_scale_monthly",
    );
    expect(resolveStripePriceId(config, "scale", "yearly")).toBe(
      "price_scale_yearly",
    );
  });

  it("does not resolve Free or Enterprise price ids", () => {
    expect(() => resolveStripePriceId(config, "free", "monthly")).toThrow(
      "STRIPE_PRICE_free is not configured",
    );
    expect(() => resolveStripePriceId(config, "enterprise", "yearly")).toThrow(
      "STRIPE_PRICE_enterprise is not configured",
    );
  });

  it("does not require STRIPE_PUBLISHABLE_KEY to construct the server client", () => {
    const previous = process.env.STRIPE_PUBLISHABLE_KEY;
    delete process.env.STRIPE_PUBLISHABLE_KEY;
    try {
      expect(() => createBillingStripeClient(config)).not.toThrow();
    } finally {
      if (previous === undefined) delete process.env.STRIPE_PUBLISHABLE_KEY;
      else process.env.STRIPE_PUBLISHABLE_KEY = previous;
    }
  });
});
