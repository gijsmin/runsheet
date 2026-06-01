import { describe, expect, it } from "vitest";
import { redactSensitiveFragments } from "./redact-stripe-error";

describe("Stripe error redaction", () => {
  it("redacts payment method, charge, and card identifiers", () => {
    expect(
      redactSensitiveFragments(
        "Failed for pm_123 card_456 ch_789 at https://billing.stripe.test/x",
      ),
    ).toBe(
      "Failed for [redacted_id] [redacted_id] [redacted_id] at [redacted_url]",
    );
  });
});
