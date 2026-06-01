import { describe, expect, it } from "vitest";
import { assertSafeStripeUrl } from "@/modules/workspaces/billing/lib/safe-external-navigate";

describe("assertSafeStripeUrl", () => {
  it("accepts the exact Stripe Checkout host", () => {
    expect(
      assertSafeStripeUrl("https://checkout.stripe.com/c/pay/abc123"),
    ).toEqual({
      ok: true,
    });
  });

  it("accepts the exact Stripe Customer Portal host", () => {
    expect(
      assertSafeStripeUrl("https://billing.stripe.com/session/xyz"),
    ).toEqual({ ok: true });
  });

  it("rejects subdomains that contain a Stripe host", () => {
    expect(
      assertSafeStripeUrl("https://evil.checkout.stripe.com/c/pay/abc123"),
    ).toEqual({ ok: false, reason: "bad-host" });
    expect(
      assertSafeStripeUrl("https://checkout.stripe.com.evil.example/"),
    ).toEqual({ ok: false, reason: "bad-host" });
  });

  it("rejects http:// URLs", () => {
    expect(
      assertSafeStripeUrl("http://checkout.stripe.com/c/pay/abc123"),
    ).toEqual({ ok: false, reason: "non-https" });
  });

  it("rejects javascript: URLs", () => {
    expect(assertSafeStripeUrl("javascript:alert(1)")).toEqual({
      ok: false,
      reason: "non-https",
    });
  });

  it("rejects malformed URLs", () => {
    expect(assertSafeStripeUrl("not-a-url")).toEqual({
      ok: false,
      reason: "invalid-url",
    });
    expect(assertSafeStripeUrl("")).toEqual({
      ok: false,
      reason: "invalid-url",
    });
  });

  it("rejects unrelated HTTPS hosts", () => {
    expect(assertSafeStripeUrl("https://example.com/pay")).toEqual({
      ok: false,
      reason: "bad-host",
    });
  });

  it("compares the host case-insensitively", () => {
    expect(assertSafeStripeUrl("https://CHECKOUT.STRIPE.COM/c/pay")).toEqual({
      ok: true,
    });
  });
});
