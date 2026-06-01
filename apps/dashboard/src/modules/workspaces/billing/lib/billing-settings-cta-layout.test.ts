import { describe, expect, it } from "vitest";
import {
  resolveCurrentPlanCardCtas,
  resolveUsageSummaryHeaderCtas,
} from "@/modules/workspaces/billing/lib/billing-settings-cta-layout";

describe("resolveCurrentPlanCardCtas", () => {
  it("keeps free workspaces on a single primary card action", () => {
    expect(
      resolveCurrentPlanCardCtas({
        planKey: "FREE",
        subscriptionStatus: "FREE",
        cancelAtPeriodEnd: false,
      }),
    ).toEqual({
      showChangePlan: true,
      showManageBilling: false,
      showIntervalBadge: false,
    });
  });

  it("shows paid-plan actions inside the current plan card", () => {
    expect(
      resolveCurrentPlanCardCtas({
        planKey: "PRO",
        subscriptionStatus: "ACTIVE",
        cancelAtPeriodEnd: false,
      }),
    ).toEqual({
      showChangePlan: true,
      showManageBilling: true,
      showIntervalBadge: true,
    });
  });

  it("hides the interval badge when the subscription is canceling", () => {
    expect(
      resolveCurrentPlanCardCtas({
        planKey: "PRO",
        subscriptionStatus: "ACTIVE",
        cancelAtPeriodEnd: true,
      }),
    ).toEqual({
      showChangePlan: true,
      showManageBilling: true,
      showIntervalBadge: false,
    });
  });
});

describe("resolveUsageSummaryHeaderCtas", () => {
  it("always exposes compare all plans from the usage header", () => {
    expect(resolveUsageSummaryHeaderCtas()).toEqual({
      showCompareAllPlans: true,
    });
  });
});
