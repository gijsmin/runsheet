import { describe, expect, it } from "vitest";
import { buildCurrentPlanCardViewModel } from "@/modules/workspaces/billing/lib/current-plan-card-view-model";

const baseBilling = {
  planKey: "PRO",
  billingInterval: "MONTHLY",
  subscriptionStatus: "ACTIVE",
  cancelAtPeriodEnd: false,
  currentPeriodEnd: "2026-06-25T10:00:00.000Z",
  nextPaymentAttemptAt: null,
  pendingEffectiveAt: null,
  billingEmail: "billing@example.com",
  defaultPaymentMethod: {
    brand: "visa",
    last4: "4242",
    expMonth: 5,
    expYear: 2028,
  },
} as const;

const proPlan = {
  currency: "eur",
  monthlyPriceCents: 4900,
  yearlyMonthlyPriceCents: 3900,
} as const;

describe("buildCurrentPlanCardViewModel", () => {
  it("resolves free-plan card copy and primary action state", () => {
    expect(
      buildCurrentPlanCardViewModel({
        billing: {
          ...baseBilling,
          planKey: "FREE",
          billingInterval: null,
          subscriptionStatus: "FREE",
          billingEmail: null,
          defaultPaymentMethod: null,
        },
        currentPlan: null,
        changePlanDisabled: true,
        manageBillingDisabled: false,
        helperId: "billing-helper",
      }),
    ).toMatchObject({
      isFree: true,
      planDisplayName: "Free",
      priceText: "€0 · forever",
      billingText: "No billing",
      billedToText: "Not required",
      resolvedPaymentMethodText: "None",
      mobilePriceText: "€0",
      mobileBillingText: "No card required",
      mobilePrimaryDisabled: true,
      mobilePrimaryHelperId: "billing-helper",
      mobilePrimaryLabel: "Upgrade plan",
      changePlanHelperId: "billing-helper",
      manageBillingHelperId: undefined,
      showPaymentRetry: false,
    });
  });

  it("resolves paid-plan pricing, card copy, and retry fields", () => {
    expect(
      buildCurrentPlanCardViewModel({
        billing: {
          ...baseBilling,
          subscriptionStatus: "PAST_DUE",
          nextPaymentAttemptAt: "2026-05-30T10:00:00.000Z",
        },
        currentPlan: proPlan,
        changePlanDisabled: false,
        manageBillingDisabled: true,
        helperId: "billing-helper",
      }),
    ).toMatchObject({
      isFree: false,
      planDisplayName: "Pro",
      priceText: "€49 / mo",
      billingText: "Monthly",
      billedToText: "billing@example.com",
      resolvedPaymentMethodText: "Visa •••• 4242",
      mobilePriceText: "€49 / mo",
      mobileBillingText: "Monthly",
      mobilePrimaryDisabled: true,
      mobilePrimaryHelperId: "billing-helper",
      mobilePrimaryLabel: "Manage billing",
      changePlanHelperId: undefined,
      manageBillingHelperId: "billing-helper",
      paymentRetryLabel: "30 May 2026",
      showPaymentRetry: true,
    });
  });
});
