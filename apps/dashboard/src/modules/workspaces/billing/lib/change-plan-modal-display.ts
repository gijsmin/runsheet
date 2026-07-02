import type { TranslationKey, useTranslation } from "@runsheet/i18n";
import type { PlanCatalogEntry } from "@/modules/workspaces/billing/api/use-plan-catalog";
import type { BillingInterval } from "@/modules/workspaces/billing/components/change-plan-modal.types";
import { SELF_SERVICE_PLAN_KEYS } from "@/modules/workspaces/billing/lib/billing-pricing-config";
import type { ChangePlanModalTarget } from "@/modules/workspaces/billing/lib/change-plan-modal-target";
import { formatLimit } from "@/modules/workspaces/billing/lib/format-limit";
import { formatPlanPrice } from "@/modules/workspaces/billing/lib/format-plan-price";
import type { PlanKey } from "@/modules/workspaces/billing/lib/plan-key";

type Translate = ReturnType<typeof useTranslation>;

const lowerIntervalLabel = (interval: BillingInterval, t: Translate): string =>
  interval === "YEARLY"
    ? t("billing.interval.yearly").toLowerCase()
    : t("billing.interval.monthly").toLowerCase();

/** Lowercase "monthly" / "yearly" label for a billing interval; null when unknown. */
export const intervalLabel = (
  interval: BillingInterval | null,
  t: Translate,
): string | null => (interval ? lowerIntervalLabel(interval, t) : null);

/** Note translation key for a change-plan flow path; null when there's no note. */
export const flowNoteKey = (
  targetConfig: ChangePlanModalTarget | null,
): TranslationKey | null => {
  if (!targetConfig) return null;
  switch (targetConfig.path) {
    case "FREE_TO_PRO":
    case "FREE_TO_SCALE":
      return "billing.modal.changePlan.checkoutNote";
    case "PRO_TO_SCALE":
    case "SCALE_TO_PRO":
      return "billing.modal.changePlan.planChangeNote";
    case "PAID_TO_FREE":
      return "billing.modal.changePlan.downgradeNote";
    default:
      return null;
  }
};

/** Reorders plans into the canonical change-plan modal order; drops plans not in the catalog. */
export const orderedChangePlanPlans = (
  plans: readonly PlanCatalogEntry[],
): PlanCatalogEntry[] => {
  const byKey = new Map<PlanKey, PlanCatalogEntry>(
    plans.map((plan) => [plan.key, plan]),
  );
  return SELF_SERVICE_PLAN_KEYS.flatMap((key) => {
    const plan = byKey.get(key);
    return plan ? [plan] : [];
  });
};

/** Price label + subline (e.g. "per month · yearly") for a plan at the given interval. */
export const planPriceParts = (
  plan: PlanCatalogEntry,
  interval: BillingInterval,
  t: Translate,
): { label: string; subline: string } => {
  const cents =
    interval === "YEARLY"
      ? plan.yearlyMonthlyPriceCents
      : plan.monthlyPriceCents;
  return {
    label: formatPlanPrice(cents, plan.currency),
    subline: `${t("billing.interval.perMonth")} · ${lowerIntervalLabel(interval, t)}`,
  };
};

/** Compact-aware label for a plan limit; "Unlim" for compact unlimited, otherwise the catalog value. */
export const limitText = (
  limit: number | null,
  t: Translate,
  compact: boolean,
): string => {
  const formatted = formatLimit(limit);
  if (formatted.kind === "unlimited") {
    return compact ? "Unlim" : t("billing.limits.unlimitedLabel");
  }
  return formatted.value;
};

/** One-line summary of a plan's attendee/event/user limits, compact-aware. */
export const planSummary = (
  plan: PlanCatalogEntry,
  t: Translate,
  compact: boolean,
): string => {
  const key: TranslationKey = compact
    ? "billing.modal.changePlan.limitSummaryMobile"
    : "billing.modal.changePlan.limitSummary";
  return t(key, {
    attendees: limitText(plan.limits.attendeesPerEvent, t, compact),
    activeEvents: limitText(plan.limits.activeEvents, t, compact),
    workspaceUsers: limitText(plan.limits.workspaceUsers, t, compact),
  });
};
