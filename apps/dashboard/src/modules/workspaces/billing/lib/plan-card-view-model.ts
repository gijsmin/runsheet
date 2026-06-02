import { translate } from "@runsheet/i18n";
import {
  PLAN_CARD_COPY,
  PLAN_NAME_KEYS,
  type SelfServicePlanKey,
} from "@/modules/workspaces/billing/lib/billing-pricing-config";
import { formatPlanPrice } from "@/modules/workspaces/billing/lib/format-plan-price";
import type { PlanCardCtaState } from "@/modules/workspaces/billing/lib/plan-card-cta-state";

type BillingInterval = "MONTHLY" | "YEARLY";

type PlanCardPlan = {
  key: SelfServicePlanKey;
  currency: string;
  monthlyPriceCents: number;
  yearlyMonthlyPriceCents: number;
};

export type PlanCardViewModel = ReturnType<typeof buildPlanCardViewModel>;

export const buildPlanCardViewModel = ({
  plan,
  interval,
  cta,
}: {
  plan: PlanCardPlan;
  interval: BillingInterval;
  cta: PlanCardCtaState;
}) => {
  const isFree = plan.key === "FREE";
  const priceCents =
    interval === "YEARLY"
      ? plan.yearlyMonthlyPriceCents
      : plan.monthlyPriceCents;
  const copy = PLAN_CARD_COPY[plan.key];
  const ctaLabel =
    cta.kind === "currentPlan"
      ? translate("billing.currentPlanBadge")
      : cta.ctaLabelKey
        ? translate(cta.ctaLabelKey)
        : null;

  return {
    isFree,
    planKey: plan.key,
    planName: translate(PLAN_NAME_KEYS[plan.key]),
    description: translate(copy.descriptionKey),
    bulletLabels: copy.bulletKeys.map((bulletKey) => translate(bulletKey)),
    extraBulletCount: copy.extraBulletCount ?? 0,
    priceCents,
    priceText: formatPlanPrice(priceCents, plan.currency),
    desktopBillingNote: isFree
      ? translate("billing.plans.free.freeForever")
      : interval === "YEARLY"
        ? translate("billing.plans.pro.billedAnnually")
        : translate("billing.plans.pro.billedMonthly"),
    mobilePriceParts: formatPriceParts(priceCents, plan.currency),
    mobilePriceMeta: isFree
      ? translate("billing.plans.free.noCardRequiredShort")
      : interval === "YEARLY"
        ? translate("billing.plans.pro.billedYearlyShort")
        : translate("billing.plans.pro.billedMonthlyShort"),
    ctaLabel,
    isSubtleMobileCta:
      plan.key === "SCALE" && cta.kind !== "currentPlan" && !cta.disabled,
  };
};

export const formatPriceParts = (
  amountCents: number,
  currency: string,
): { currency: string; amount: string } => {
  const major = amountCents / 100;
  const hasFractionalCents = amountCents % 100 !== 0;
  const parts = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: hasFractionalCents ? 2 : 0,
    maximumFractionDigits: hasFractionalCents ? 2 : 0,
  }).formatToParts(major);
  const currencyPart = parts.find((part) => part.type === "currency")?.value;
  const amount = parts
    .filter((part) => part.type !== "currency" && part.type !== "literal")
    .map((part) => part.value)
    .join("");

  return {
    currency: currencyPart ?? currency,
    amount,
  };
};
