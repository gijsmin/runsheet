import { describe, expect, it } from "vitest";
import { resolveEnterpriseContactHref } from "@/modules/workspaces/billing/lib/enterprise-contact";

describe("resolveEnterpriseContactHref", () => {
  it("returns the documented mailto by default", () => {
    expect(resolveEnterpriseContactHref()).toBe("mailto:sales@runsheet.events");
  });

  it("uses the configured in-app contact route when provided", () => {
    expect(resolveEnterpriseContactHref({ inAppRoute: "/contact-sales" })).toBe(
      "/contact-sales",
    );
  });

  it("ignores an empty/undefined route override", () => {
    expect(resolveEnterpriseContactHref({})).toBe(
      "mailto:sales@runsheet.events",
    );
    expect(resolveEnterpriseContactHref({ inAppRoute: "" })).toBe(
      "mailto:sales@runsheet.events",
    );
  });
});
