import { resolvePaymentCardBrandIconSrc } from "@runsheet/ui/components/data-display/payment-card-brand-icon";
import { describe, expect, it } from "vitest";

describe("resolvePaymentCardBrandIconSrc", () => {
  it("resolves known card brands to bundled public icons", () => {
    expect(resolvePaymentCardBrandIconSrc("mastercard")).toBe(
      "/icons/cards/mastercard.svg",
    );
    expect(resolvePaymentCardBrandIconSrc("Visa")).toBe(
      "/icons/cards/visa.svg",
    );
  });

  it("normalizes Stripe-style aliases before resolving icons", () => {
    expect(resolvePaymentCardBrandIconSrc("american_express")).toBe(
      "/icons/cards/amex.svg",
    );
    expect(resolvePaymentCardBrandIconSrc("Diners Club")).toBe(
      "/icons/cards/diners.svg",
    );
    expect(resolvePaymentCardBrandIconSrc("union pay")).toBe(
      "/icons/cards/unionpay.svg",
    );
  });

  it("falls back to the generic card icon for missing or unknown brands", () => {
    expect(resolvePaymentCardBrandIconSrc(null)).toBe(
      "/icons/cards/generic.svg",
    );
    expect(resolvePaymentCardBrandIconSrc("totally-new-card")).toBe(
      "/icons/cards/generic.svg",
    );
  });
});
