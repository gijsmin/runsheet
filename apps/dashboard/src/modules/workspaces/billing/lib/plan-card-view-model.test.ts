import { describe, expect, it } from "vitest";
import type { PlanCardCtaState } from "@/modules/workspaces/billing/lib/plan-card-cta-state";
import { buildPlanCardViewModel } from "@/modules/workspaces/billing/lib/plan-card-view-model";

const activeCta: PlanCardCtaState = {
  kind: "upgradePaid",
  targetPlan: "SCALE",
  showCurrentPlanBadge: false,
  disabled: false,
  ctaLabelKey: "billing.actions.confirmUpgrade",
};

const currentPlanCta: PlanCardCtaState = {
  kind: "currentPlan",
  targetPlan: null,
  showCurrentPlanBadge: true,
  disabled: true,
  ctaLabelKey: null,
};

describe("buildPlanCardViewModel", () => {
  it("builds paid yearly plan display state", () => {
    const viewModel = buildPlanCardViewModel({
      plan: {
        key: "SCALE",
        currency: "eur",
        monthlyPriceCents: 19_900,
        yearlyMonthlyPriceCents: 15_900,
      },
      interval: "YEARLY",
      cta: activeCta,
    });

    expect(viewModel).toMatchObject({
      isFree: false,
      planKey: "SCALE",
      planName: "Scale",
      description: "For larger event teams.",
      priceCents: 15_900,
      priceText: "€159",
      desktopBillingNote: "Billed annually",
      mobilePriceMeta: "billed yearly",
      ctaLabel: "Confirm upgrade",
      isSubtleMobileCta: true,
    });
    expect(viewModel.mobilePriceParts).toEqual({
      currency: "€",
      amount: "159",
    });
    expect(viewModel.bulletLabels).toContain("Priority support");
  });

  it("builds free current-plan copy and disabled CTA label", () => {
    const viewModel = buildPlanCardViewModel({
      plan: {
        key: "FREE",
        currency: "eur",
        monthlyPriceCents: 0,
        yearlyMonthlyPriceCents: 0,
      },
      interval: "MONTHLY",
      cta: currentPlanCta,
    });

    expect(viewModel).toMatchObject({
      isFree: true,
      planKey: "FREE",
      planName: "Free",
      priceText: "€0",
      desktopBillingNote: "Free forever · no card required",
      mobilePriceMeta: "no card required",
      ctaLabel: "Current plan",
      isSubtleMobileCta: false,
    });
  });
});
