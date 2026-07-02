import type { useTranslation } from "@runsheet/i18n";
import type { PlanCatalogEntry } from "@/modules/workspaces/billing/api/use-plan-catalog";
import { formatPlanPrice } from "@/modules/workspaces/billing/lib/format-plan-price";

type Translate = ReturnType<typeof useTranslation>;
type BillingInterval = "MONTHLY" | "YEARLY";

export const intervalLabel = (
  interval: BillingInterval | null,
  t: Translate,
): string => {
  if (interval === "MONTHLY") return t("billing.card.interval.monthly");
  if (interval === "YEARLY") return t("billing.card.interval.yearly");
  return t("common.notAvailable");
};

export const planMonthlyPriceLabel = (
  plan: PlanCatalogEntry | null,
  interval: BillingInterval | null,
  t: Translate,
): string | null => {
  if (!plan || plan.key === "ENTERPRISE") return null;
  const amount =
    interval === "YEARLY"
      ? plan.yearlyMonthlyPriceCents
      : plan.monthlyPriceCents;

  return `${formatPlanPrice(amount, plan.currency)}${t(
    "billing.interval.perMonthCompact",
  )}`;
};
