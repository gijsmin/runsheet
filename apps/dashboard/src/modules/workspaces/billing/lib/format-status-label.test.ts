import { describe, expect, it } from "vitest";
import { formatStatusLabel } from "@/modules/workspaces/billing/lib/format-status-label";

describe("formatStatusLabel", () => {
  it("maps each subscription status to its i18n key", () => {
    expect(formatStatusLabel({ status: "FREE" })).toBe("billing.status.free");
    expect(formatStatusLabel({ status: "TRIALING" })).toBe(
      "billing.status.trialing",
    );
    expect(formatStatusLabel({ status: "ACTIVE" })).toBe(
      "billing.status.active",
    );
    expect(formatStatusLabel({ status: "PAST_DUE" })).toBe(
      "billing.status.pastDue",
    );
    expect(formatStatusLabel({ status: "CANCELED" })).toBe(
      "billing.status.canceled",
    );
    expect(formatStatusLabel({ status: "UNPAID" })).toBe(
      "billing.status.unpaid",
    );
    expect(formatStatusLabel({ status: "INCOMPLETE" })).toBe(
      "billing.status.incomplete",
    );
  });

  it("overrides ACTIVE + cancelAtPeriodEnd to the canceling label", () => {
    expect(
      formatStatusLabel({ status: "ACTIVE", cancelAtPeriodEnd: true }),
    ).toBe("billing.status.canceling");
  });

  it("does not override past_due + cancelAtPeriodEnd (past due wins)", () => {
    expect(
      formatStatusLabel({ status: "PAST_DUE", cancelAtPeriodEnd: true }),
    ).toBe("billing.status.pastDue");
  });

  it("ignores cancelAtPeriodEnd when false", () => {
    expect(
      formatStatusLabel({ status: "ACTIVE", cancelAtPeriodEnd: false }),
    ).toBe("billing.status.active");
  });
});
