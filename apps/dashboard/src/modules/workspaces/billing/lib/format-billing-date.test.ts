import { describe, expect, it } from "vitest";
import { formatBillingDate } from "@/modules/workspaces/billing/lib/format-billing-date";

describe("formatBillingDate", () => {
  it("formats an ISO timestamp as 'D Month YYYY' by default", () => {
    expect(formatBillingDate("2027-03-14T00:00:00.000Z")).toBe("14 March 2027");
  });

  it("uses the compact form when requested", () => {
    expect(
      formatBillingDate("2027-03-14T00:00:00.000Z", { compact: true }),
    ).toBe("14 Mar 2027");
  });

  it("returns null for null input", () => {
    expect(formatBillingDate(null)).toBeNull();
  });

  it("returns null for an empty string", () => {
    expect(formatBillingDate("")).toBeNull();
  });

  it("returns null for an unparseable string", () => {
    expect(formatBillingDate("not-a-date")).toBeNull();
  });
});
