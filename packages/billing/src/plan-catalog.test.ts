import { describe, expect, it } from "vitest";
import { isFreePlan, isPaidPlanKey, PLANS } from "./constants";
import { getPlanConfig, PLAN_CATALOG_LIST } from "./plan-catalog";

describe("PLAN_CATALOG", () => {
  it("exposes typed plan key constants and guards", () => {
    expect(PLANS.FREE).toBe("free");
    expect(isFreePlan(PLANS.FREE)).toBe(true);
    expect(isFreePlan(PLANS.PRO)).toBe(false);
    expect(isPaidPlanKey(PLANS.PRO)).toBe(true);
    expect(isPaidPlanKey(PLANS.SCALE)).toBe(true);
    expect(isPaidPlanKey(PLANS.FREE)).toBe(false);
    expect(isPaidPlanKey(PLANS.ENTERPRISE)).toBe(false);
  });

  it("contains the four locked 0020 plans in display order", () => {
    expect(PLAN_CATALOG_LIST.map((plan) => plan.planKey)).toEqual([
      PLANS.FREE,
      PLANS.PRO,
      PLANS.SCALE,
      PLANS.ENTERPRISE,
    ]);
  });

  it("exposes exact first-slice billing limits and prices", () => {
    expect(getPlanConfig("free").limits).toEqual({
      activeEvents: 1,
      attendeesPerEvent: 50,
      guestlistsPerEvent: 2,
      partnerOrdersPerEvent: 3,
      workspaceUsers: 1,
    });
    expect(getPlanConfig("pro").limits.activeEvents).toBe(5);
    expect(getPlanConfig("pro").limits.partnerOrdersPerEvent).toBe(25);
    expect(getPlanConfig("pro").limits.workspaceUsers).toBe(10);
    expect(getPlanConfig("pro").prices).toMatchObject({
      yearlyMonthly: 4900,
      monthly: 5900,
      currency: "eur",
    });
    expect(getPlanConfig("scale").limits.partnerOrdersPerEvent).toBeNull();
    expect(getPlanConfig("enterprise").stripePriceEnvKeys).toEqual({
      yearly: null,
      monthly: null,
    });
  });

  it("keeps 0020-only features read-only and non-enforcing", () => {
    expect(getPlanConfig("free").features.basicCheckIn).toBe(true);
    expect(getPlanConfig("free").features.advancedRolesAndPermissions).toBe(
      false,
    );
    expect(getPlanConfig("scale").features.advancedRolesAndPermissions).toBe(
      true,
    );
    expect(getPlanConfig("enterprise").features.sso).toBe(true);
  });
});
