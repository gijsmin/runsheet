import { en, translate } from "@runsheet/i18n";
import { describe, expect, it } from "vitest";

describe("billing overview copy", () => {
  it("uses the combined usage and limits section copy", () => {
    expect(translate("billing.usage.title")).toBe("Plan usage and limits");
    expect(translate("billing.usage.subtitle", { date: "20 May 2026" })).toBe(
      "Based on workspace activity from 20 May 2026 onward.",
    );
  });

  it("does not keep removed billing overview actions in billing copy", () => {
    const billingCopy = JSON.stringify(en.billing);

    expect(billingCopy).not.toContain("Your plan includes");
    expect(billingCopy).not.toContain("View detailed usage");
  });

  it("uses partner-order wording for order usage labels", () => {
    expect(translate("billing.limits.partnerOrdersPerEvent")).toBe(
      "Partner orders per event",
    );
    expect(translate("billing.limits.largestEventPartnerOrders")).toBe(
      "Partner orders in largest event",
    );
    expect(translate("billing.overLimit.row.orders")).toBe(
      "Existing partner orders stay accessible. New submissions for this event may be blocked.",
    );

    const billingCopy = JSON.stringify(en.billing);
    expect(billingCopy).not.toContain("Submitted orders");
    expect(billingCopy).not.toContain("submitted orders");
  });

  it("keeps billing status banners limited to implemented billing behavior", () => {
    expect(translate("billing.overLimit.banner.body")).toBe(
      "Existing data remains available. Some new resources may be blocked until you upgrade or reduce usage.",
    );
    expect(translate("billing.pastDue.banner.body")).toBe(
      "Your workspace remains available, but billing needs attention.",
    );
    expect(translate("billing.card.cancelingHelp")).toBe(
      "Your current plan, features, and limits remain available until the end of the billing period.",
    );

    const billingCopy = JSON.stringify(en.billing);
    expect(billingCopy).not.toContain("Check-in");
    expect(billingCopy).not.toContain("QR scanning");
    expect(billingCopy).not.toContain("attendee lookup");
    expect(billingCopy).not.toContain("exports continue");
    expect(billingCopy).not.toContain("Live event operations");
    expect(billingCopy).not.toContain("live event operations");
  });
});
