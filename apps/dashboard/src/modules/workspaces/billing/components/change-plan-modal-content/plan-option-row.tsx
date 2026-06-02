import { useTranslation } from "@runsheet/i18n";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { cn } from "@runsheet/ui/lib/utils";
import { getPlanNameKey } from "@/modules/workspaces/billing/lib/billing-pricing-config";
import {
  planPriceParts,
  planSummary,
} from "@/modules/workspaces/billing/lib/change-plan-modal-display";
import type { PlanKey } from "@/modules/workspaces/billing/lib/change-plan-modal-target";
import type { PlanOptionRowProps } from "../change-plan-modal.types";

export const PlanOptionRow = ({
  plan,
  interval,
  state,
  showMostPopular,
  showOverLimits,
  compact,
  onSelect,
}: PlanOptionRowProps) => {
  const t = useTranslation();
  const planKey = plan.key as PlanKey;
  const summary = planSummary(plan, t, compact);
  const { label: priceLabel, subline: priceSubline } = planPriceParts(
    plan,
    interval,
    t,
  );

  const badge = (() => {
    if (state.isCurrent) {
      return (
        <Badge className="bg-status-green-soft text-status-green-fg">
          {t("billing.currentPlanBadge")}
        </Badge>
      );
    }
    if (showOverLimits) {
      return (
        <Badge className="bg-status-orange-soft text-status-orange-fg">
          {t("billing.status.overLimitBadge")}
        </Badge>
      );
    }
    if (showMostPopular) {
      return (
        <Badge className="bg-brand-soft text-brand-soft-fg">
          {t("billing.plans.pro.mostPopular")}
        </Badge>
      );
    }
    return null;
  })();

  return (
    <button
      type="button"
      role="radio"
      aria-checked={state.isSelected}
      aria-disabled={!state.selectable}
      disabled={!state.selectable}
      onClick={() => onSelect(planKey)}
      className={cn(
        "flex w-full items-center gap-3 rounded-lg border bg-surface px-4 py-3 text-left transition-colors disabled:cursor-default disabled:opacity-100",
        state.isSelected
          ? "border-brand bg-brand-soft/25 ring-1 ring-brand"
          : "border-border-1 hover:border-border-2 hover:bg-surface-2",
        state.isCurrent && "border-dashed bg-surface-2",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-4 shrink-0 items-center justify-center rounded-full border",
          state.isSelected ? "border-brand" : "border-border-2",
        )}
      >
        {state.isSelected ? (
          <span className="size-2 rounded-full bg-brand" />
        ) : null}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-heading text-base font-medium text-text-1">
            {t(getPlanNameKey(planKey))}
          </span>
          {badge}
        </span>
        <span className="text-xs text-text-3">{summary}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-0.5">
        <span className="font-heading text-base font-medium text-text-1">
          {priceLabel}
        </span>
        <span className="text-xs text-text-3">{priceSubline}</span>
      </span>
    </button>
  );
};
