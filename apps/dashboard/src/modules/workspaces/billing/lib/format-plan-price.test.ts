import { describe, expect, it } from "vitest";
import { formatPlanPrice } from "@/modules/workspaces/billing/lib/format-plan-price";

describe("formatPlanPrice", () => {
  it("formats a non-zero EUR price with no decimal cents", () => {
    expect(formatPlanPrice(4900, "EUR")).toBe("€49");
    expect(formatPlanPrice(19900, "EUR")).toBe("€199");
  });

  it("formats zero as €0 for the Free plan", () => {
    expect(formatPlanPrice(0, "EUR")).toBe("€0");
  });

  it("appends the ex-VAT suffix when requested", () => {
    expect(formatPlanPrice(58800, "EUR", { withExclVat: true })).toBe(
      "€588, excl. VAT",
    );
  });

  it("respects an explicit non-EUR currency", () => {
    expect(formatPlanPrice(4900, "USD")).toBe("$49");
  });

  it("keeps cents when the value is not a whole currency unit", () => {
    expect(formatPlanPrice(4999, "EUR")).toBe("€49.99");
  });
});
