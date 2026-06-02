import { translate } from "@runsheet/i18n";
import { getPlanNameKey } from "@/modules/workspaces/billing/lib/billing-pricing-config";
import { resolveCurrentPlanCardCtas } from "@/modules/workspaces/billing/lib/billing-settings-cta-layout";
import type { PlanKey } from "@/modules/workspaces/billing/lib/change-plan-modal-target";
import {
  buildCurrentPlanBillingFields,
  formatBillingInterval,
  resolveBillingEmailDisplay,
  resolvePaymentMethodDisplay,
  shouldShowPaymentRetry,
} from "@/modules/workspaces/billing/lib/current-plan-fields";
import { formatBillingDate } from "@/modules/workspaces/billing/lib/format-billing-date";
import { formatPlanPrice } from "@/modules/workspaces/billing/lib/format-plan-price";

type CurrentPlanBilling = {
  planKey: PlanKey;
  billingInterval: "MONTHLY" | "YEARLY" | null;
  subscriptionStatus:
    | "FREE"
    | "TRIALING"
    | "ACTIVE"
    | "PAST_DUE"
    | "CANCELED"
    | "UNPAID"
    | "INCOMPLETE";
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: string | null;
  nextPaymentAttemptAt: string | null;
  pendingEffectiveAt: string | null;
  billingEmail: string | null;
  defaultPaymentMethod: {
    brand: string | null;
    last4: string | null;
    expMonth?: number | null | undefined;
    expYear?: number | null | undefined;
  } | null;
};

type CurrentPlanCatalogEntry = {
  currency: string;
  monthlyPriceCents: number;
  yearlyMonthlyPriceCents: number;
};

export const buildCurrentPlanCardViewModel = ({
  billing,
  currentPlan,
  changePlanDisabled,
  manageBillingDisabled,
  helperId,
}: {
  billing: CurrentPlanBilling;
  currentPlan: CurrentPlanCatalogEntry | null;
  changePlanDisabled: boolean;
  manageBillingDisabled: boolean;
  helperId?: string | undefined;
}) => {
  const intervalLabel = formatBillingInterval(billing.billingInterval);
  const periodEndLabel = formatBillingDate(billing.currentPeriodEnd);
  const paymentRetryLabel = formatBillingDate(billing.nextPaymentAttemptAt);
  const pendingEffectiveLabel = formatBillingDate(billing.pendingEffectiveAt);
  const isFree = billing.planKey === "FREE";
  const billingEmailDisplay = resolveBillingEmailDisplay(billing);
  const paymentMethodDisplay = resolvePaymentMethodDisplay(billing);
  const showPaymentRetry =
    shouldShowPaymentRetry(billing) && paymentRetryLabel !== null;
  const ctas = resolveCurrentPlanCardCtas({
    planKey: billing.planKey,
    subscriptionStatus: billing.subscriptionStatus,
    cancelAtPeriodEnd: billing.cancelAtPeriodEnd,
  });
  const planDisplayName = translate(getPlanNameKey(billing.planKey));
  const priceLabel =
    currentPlan && !isFree && billing.planKey !== "ENTERPRISE"
      ? formatPlanPrice(
          billing.billingInterval === "YEARLY"
            ? currentPlan.yearlyMonthlyPriceCents
            : currentPlan.monthlyPriceCents,
          currentPlan.currency,
        )
      : null;
  const priceText = isFree
    ? translate("billing.card.free.price")
    : priceLabel
      ? `${priceLabel} ${translate("billing.interval.perMonth")}`
      : translate("common.notAvailable");
  const { billingText } = buildCurrentPlanBillingFields({
    planKey: billing.planKey,
    billingInterval: billing.billingInterval,
    paymentMethod:
      paymentMethodDisplay.kind === "value" ? paymentMethodDisplay.text : null,
  });
  const billedToText =
    billingEmailDisplay.kind === "value"
      ? billingEmailDisplay.text
      : billingEmailDisplay.kind === "freeNotRequired"
        ? translate("billing.paymentMethod.notRequired")
        : translate("common.notAvailable");
  const resolvedPaymentMethodText =
    paymentMethodDisplay.kind === "value"
      ? paymentMethodDisplay.text
      : paymentMethodDisplay.kind === "freeNone"
        ? translate("billing.paymentMethod.none")
        : translate("billing.paymentMethod.missing");
  const mobilePriceText = isFree
    ? formatPlanPrice(0, currentPlan?.currency ?? "eur")
    : priceText;
  const mobileBillingText = isFree
    ? translate("billing.card.free.noCardRequired")
    : billingText;
  const mobilePrimaryDisabled = isFree
    ? changePlanDisabled
    : manageBillingDisabled;

  return {
    intervalLabel,
    periodEndLabel,
    paymentRetryLabel,
    pendingEffectiveLabel,
    isFree,
    billingEmailDisplay,
    paymentMethodDisplay,
    showPaymentRetry,
    ctas,
    planDisplayName,
    priceText,
    billingText,
    billedToText,
    resolvedPaymentMethodText,
    mobilePriceText,
    mobileBillingText,
    mobilePrimaryDisabled,
    mobilePrimaryHelperId: mobilePrimaryDisabled ? helperId : undefined,
    mobilePrimaryLabel: isFree
      ? translate("billing.actions.upgradePlan")
      : translate("billing.actions.manageBilling"),
    changePlanHelperId: changePlanDisabled ? helperId : undefined,
    manageBillingHelperId: manageBillingDisabled ? helperId : undefined,
  };
};
