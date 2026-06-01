import { describe, expect, it } from "vitest";
import {
  buildCurrentPlanBillingFields,
  formatExpiry,
  formatPaymentMethodSummary,
  resolveBillingEmailDisplay,
  resolvePaymentMethodDisplay,
  shouldShowPaymentRetry,
} from "@/modules/workspaces/billing/lib/current-plan-fields";

describe("current plan fields", () => {
  it("keeps free plan billing and payment method copy distinct", () => {
    expect(
      buildCurrentPlanBillingFields({
        planKey: "FREE",
        billingInterval: null,
        paymentMethod: null,
      }),
    ).toEqual({
      billingText: "No billing",
      paymentMethodText: "Not required",
    });
  });

  it("uses billing interval and card summary for paid plans with a card", () => {
    expect(formatPaymentMethodSummary("visa", "4242")).toBe("Visa •••• 4242");
    expect(
      buildCurrentPlanBillingFields({
        planKey: "PRO",
        billingInterval: "MONTHLY",
        paymentMethod: "Visa •••• 4242",
      }),
    ).toEqual({
      billingText: "Monthly",
      paymentMethodText: "Visa •••• 4242",
    });
  });

  it("marks paid plan payment methods as missing when absent", () => {
    expect(
      buildCurrentPlanBillingFields({
        planKey: "SCALE",
        billingInterval: "YEARLY",
        paymentMethod: null,
      }),
    ).toEqual({
      billingText: "Yearly",
      paymentMethodText: "Missing",
    });
  });

  it("formats expiry values for translated payment method copy", () => {
    expect(formatExpiry(5, 2028)).toEqual({ month: "05", year: "2028" });
    expect(formatExpiry(null, 2028)).toBeNull();
    expect(formatExpiry(0, 2028)).toBeNull();
  });

  it("shows payment retry only for past-due billing with a retry date", () => {
    expect(
      shouldShowPaymentRetry({
        subscriptionStatus: "PAST_DUE",
        nextPaymentAttemptAt: "2026-05-22T10:00:00.000Z",
      }),
    ).toBe(true);
    expect(
      shouldShowPaymentRetry({
        subscriptionStatus: "ACTIVE",
        nextPaymentAttemptAt: "2026-05-22T10:00:00.000Z",
      }),
    ).toBe(false);
    expect(
      shouldShowPaymentRetry({
        subscriptionStatus: "PAST_DUE",
        nextPaymentAttemptAt: null,
      }),
    ).toBe(false);
  });

  it("resolves billing email display states without hardcoded component copy", () => {
    expect(
      resolveBillingEmailDisplay({
        planKey: "FREE",
        billingEmail: null,
      }),
    ).toEqual({ kind: "freeNotRequired" });
    expect(
      resolveBillingEmailDisplay({
        planKey: "PRO",
        billingEmail: "billing@example.com",
      }),
    ).toEqual({ kind: "value", text: "billing@example.com" });
    expect(
      resolveBillingEmailDisplay({
        planKey: "SCALE",
        billingEmail: null,
      }),
    ).toEqual({ kind: "missing" });
  });

  it("resolves payment method display states with optional expiry", () => {
    expect(
      resolvePaymentMethodDisplay({
        planKey: "FREE",
        defaultPaymentMethod: null,
      }),
    ).toEqual({ kind: "freeNone" });
    expect(
      resolvePaymentMethodDisplay({
        planKey: "PRO",
        defaultPaymentMethod: {
          brand: "mastercard",
          last4: "4444",
          expMonth: 5,
          expYear: 2028,
        },
      }),
    ).toEqual({
      kind: "value",
      text: "Mastercard •••• 4444",
      brand: "mastercard",
      last4: "4444",
      expiry: "Expires 05/2028",
    });
    expect(
      resolvePaymentMethodDisplay({
        planKey: "SCALE",
        defaultPaymentMethod: null,
      }),
    ).toEqual({ kind: "missing" });
  });
});
