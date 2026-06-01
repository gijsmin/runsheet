import { describe, expect, it } from "vitest";
import {
  buildBillingPath,
  buildBillingPlansPath,
  buildBillingUpgradePath,
} from "@/modules/workspaces/billing/lib/billing-route";

describe("billing route helpers", () => {
  it("buildBillingPath returns the billing settings path for a slug", () => {
    expect(buildBillingPath("acme")).toBe("/acme/settings/billing");
  });

  it("buildBillingPlansPath returns the plans & pricing path for a slug", () => {
    expect(buildBillingPlansPath("acme")).toBe("/acme/settings/billing/plans");
  });

  it("keeps buildBillingUpgradePath as a backwards-compatible alias", () => {
    expect(buildBillingUpgradePath("acme")).toBe(
      "/acme/settings/billing/plans",
    );
  });

  it("encodes special characters in the slug", () => {
    expect(buildBillingPath("acme/co")).toBe("/acme%2Fco/settings/billing");
  });
});
