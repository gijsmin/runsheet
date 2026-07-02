import { describe, expect, it } from "vitest";
import { mapBillingErrorCode } from "@/modules/workspaces/billing/lib/billing-error-map";

describe("mapBillingErrorCode", () => {
  it("maps every known billing error to a billing.errors.* key", () => {
    expect(mapBillingErrorCode("BILLING_NO_SUBSCRIPTION")).toBe(
      "billing.errors.BILLING_NO_SUBSCRIPTION",
    );
    expect(mapBillingErrorCode("BILLING_INVALID_TARGET_PLAN")).toBe(
      "billing.errors.BILLING_INVALID_TARGET_PLAN",
    );
    expect(mapBillingErrorCode("BILLING_STRIPE_UPDATE_FAILED")).toBe(
      "billing.errors.BILLING_STRIPE_UPDATE_FAILED",
    );
    expect(mapBillingErrorCode("BILLING_SUBSCRIPTION_ALREADY_EXISTS")).toBe(
      "billing.errors.BILLING_SUBSCRIPTION_ALREADY_EXISTS",
    );
    expect(mapBillingErrorCode("BILLING_NO_CUSTOMER")).toBe(
      "billing.errors.BILLING_NO_CUSTOMER",
    );
    expect(mapBillingErrorCode("BILLING_STRIPE_CHECKOUT_FAILED")).toBe(
      "billing.errors.BILLING_STRIPE_CHECKOUT_FAILED",
    );
    expect(mapBillingErrorCode("BILLING_STRIPE_PORTAL_FAILED")).toBe(
      "billing.errors.BILLING_STRIPE_PORTAL_FAILED",
    );
    expect(mapBillingErrorCode("INVALID_INPUT")).toBe(
      "billing.errors.INVALID_INPUT",
    );
  });

  it("falls back to billing.errors.UNKNOWN for unrecognised or missing codes", () => {
    expect(mapBillingErrorCode("SOMETHING_ELSE")).toBe(
      "billing.errors.UNKNOWN",
    );
    expect(mapBillingErrorCode(null)).toBe("billing.errors.UNKNOWN");
    expect(mapBillingErrorCode(undefined)).toBe("billing.errors.UNKNOWN");
    expect(mapBillingErrorCode("")).toBe("billing.errors.UNKNOWN");
    // enforcement codes are handled by plan-limit-error.ts, not this map
    expect(mapBillingErrorCode("PLAN_LIMIT_EXCEEDED")).toBe(
      "billing.errors.UNKNOWN",
    );
  });
});
