import { describe, expect, it } from "vitest";
import {
  buildChangePlanOptionStates,
  resolveBillingOverviewAction,
} from "@/modules/workspaces/billing/lib/billing-change-plan-flow";
import type { PlanKey } from "@/modules/workspaces/billing/lib/change-plan-modal-target";

describe("billing change-plan flow", () => {
  it("opens the change-plan dialog from the current plan primary CTA", () => {
    expect(
      resolveBillingOverviewAction({
        action: "current_plan_primary",
        currentPlanKey: "FREE",
        workspaceSlug: "acme",
      }),
    ).toEqual({ kind: "openChangePlan", targetPlan: "PRO" });

    expect(
      resolveBillingOverviewAction({
        action: "current_plan_primary",
        currentPlanKey: "PRO",
        workspaceSlug: "acme",
      }),
    ).toEqual({ kind: "openChangePlan", targetPlan: "SCALE" });
  });

  it("keeps compare actions on the pricing table route", () => {
    expect(
      resolveBillingOverviewAction({
        action: "compare_plans",
        currentPlanKey: "FREE",
        workspaceSlug: "acme",
      }),
    ).toEqual({
      kind: "navigateToPricing",
      href: "/acme/settings/billing/plans",
    });
  });

  it("preselects Scale for over-limit upgrade prompts before contact sales is needed", () => {
    expect(
      resolveBillingOverviewAction({
        action: "over_limit_upgrade",
        currentPlanKey: "FREE",
        workspaceSlug: "acme",
      }),
    ).toEqual({ kind: "openChangePlan", targetPlan: "SCALE" });

    expect(
      resolveBillingOverviewAction({
        action: "over_limit_upgrade",
        currentPlanKey: "PRO",
        workspaceSlug: "acme",
      }),
    ).toEqual({ kind: "openChangePlan", targetPlan: "SCALE" });

    expect(
      resolveBillingOverviewAction({
        action: "over_limit_upgrade",
        currentPlanKey: "SCALE",
        workspaceSlug: "acme",
      }),
    ).toEqual({ kind: "contactSales" });
  });

  it("marks the current plan separately from the selected target plan", () => {
    const states = buildChangePlanOptionStates({
      plans: ["FREE", "PRO", "SCALE"].map((key) => ({
        key: key as PlanKey,
      })),
      currentPlanKey: "PRO",
      selectedPlanKey: "SCALE",
    });

    expect(states).toEqual([
      {
        planKey: "FREE",
        isCurrent: false,
        isSelected: false,
        selectable: true,
      },
      { planKey: "PRO", isCurrent: true, isSelected: false, selectable: false },
      {
        planKey: "SCALE",
        isCurrent: false,
        isSelected: true,
        selectable: true,
      },
    ]);
  });
});
