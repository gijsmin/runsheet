import type { TranslationKey } from "@runsheet/i18n";
import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { cn } from "@runsheet/ui/lib/utils";
import { useMemo } from "react";
import type { PlanCatalogEntry } from "@/modules/workspaces/billing/api/use-plan-catalog";
import { BillingIntervalToggle } from "@/modules/workspaces/billing/components/billing-interval-toggle";
import { PlanOptionRow } from "@/modules/workspaces/billing/components/change-plan-modal-content/plan-option-row";
import { DowngradeWarning } from "@/modules/workspaces/billing/components/downgrade-warning";
import { buildChangePlanOptionStates } from "@/modules/workspaces/billing/lib/billing-change-plan-flow";
import { getPlanNameKey } from "@/modules/workspaces/billing/lib/billing-pricing-config";
import {
  intervalLabel,
  orderedChangePlanPlans,
} from "@/modules/workspaces/billing/lib/change-plan-modal-display";
import type {
  ChangePlanModalTarget,
  PlanKey,
} from "@/modules/workspaces/billing/lib/change-plan-modal-target";
import { resolveEnterpriseContactHref } from "@/modules/workspaces/billing/lib/enterprise-contact";
import type { BillingInterval } from "./change-plan-modal.types";

export {
  flowNoteKey,
  intervalLabel,
} from "@/modules/workspaces/billing/lib/change-plan-modal-display";

export const HeaderDescription = ({
  currentPlan,
  currentInterval,
}: {
  currentPlan: PlanCatalogEntry | null;
  currentInterval: BillingInterval | null;
}) => {
  const t = useTranslation();
  if (!currentPlan) return null;
  const interval = intervalLabel(currentInterval, t);
  const planName = t(getPlanNameKey(currentPlan.key as PlanKey));
  return (
    <span>
      {t("billing.modal.changePlan.subtitle", {
        plan: planName,
        interval: interval ? `, ${interval}` : "",
      })}
    </span>
  );
};

export const ChangePlanModalBody = ({
  plans,
  currentPlan,
  targetPlan,
  interval,
  setInterval,
  onTargetPlanChange,
  targetConfig,
  showDowngradeWarning,
  downgradeViolations,
  downgradeOverrunFetching,
  errorKey,
  yearlySavingsPercent,
  compact = false,
}: {
  plans: readonly PlanCatalogEntry[];
  currentPlan: PlanCatalogEntry | null;
  targetPlan: PlanCatalogEntry | null;
  interval: BillingInterval;
  setInterval: (next: BillingInterval) => void;
  onTargetPlanChange: (planKey: PlanKey) => void;
  targetConfig: ChangePlanModalTarget | null;
  showDowngradeWarning: boolean;
  downgradeViolations: Array<{
    resource: string;
    current: number;
    targetLimit: number;
  }>;
  downgradeOverrunFetching: boolean;
  errorKey: TranslationKey | null;
  yearlySavingsPercent: number;
  compact?: boolean;
}) => {
  const t = useTranslation();
  const orderedPlans = useMemo(() => orderedChangePlanPlans(plans), [plans]);
  const currentPlanKey = currentPlan?.key as PlanKey | undefined;
  const selectedPlanKey = targetPlan?.key as PlanKey | undefined;
  const optionStates = useMemo(() => {
    if (!currentPlanKey) {
      return orderedPlans.map((plan) => ({
        planKey: plan.key as PlanKey,
        isCurrent: false,
        isSelected: plan.key === selectedPlanKey,
        selectable: true,
      }));
    }
    return buildChangePlanOptionStates({
      plans: orderedPlans.map((plan) => ({ key: plan.key as PlanKey })),
      currentPlanKey,
      selectedPlanKey: selectedPlanKey ?? null,
    });
  }, [currentPlanKey, orderedPlans, selectedPlanKey]);
  const stateByPlanKey = new Map(
    optionStates.map((state) => [state.planKey, state]),
  );

  const isDowngradeToFree = targetConfig?.path === "PAID_TO_FREE";
  const interactiveToggle = targetConfig?.showIntervalToggle ?? false;

  return (
    <div className="flex flex-col gap-4">
      <div
        className={cn(
          "flex flex-col gap-3",
          !compact && "sm:flex-row sm:items-center sm:justify-between",
        )}
      >
        <p className="text-xs text-text-3">
          {t("billing.modal.changePlan.vatNote")}
        </p>
        {interactiveToggle ? (
          <BillingIntervalToggle
            value={interval}
            onChange={setInterval}
            yearlySavingsPercent={yearlySavingsPercent}
            className={compact ? "w-full" : ""}
          />
        ) : null}
      </div>

      {showDowngradeWarning && targetPlan ? (
        <DowngradeWarning
          targetPlanName={t(getPlanNameKey(targetPlan.key as PlanKey))}
          violations={downgradeViolations}
          fetching={downgradeOverrunFetching}
        />
      ) : null}

      <div
        className="flex flex-col gap-2"
        role="radiogroup"
        aria-label={t("billing.modal.changePlan.planOptionsLabel")}
      >
        {orderedPlans.map((plan) => {
          const state = stateByPlanKey.get(plan.key as PlanKey);
          if (!state) return null;
          const showMostPopular = plan.key === "PRO" && !state.isCurrent;
          const showOverLimits =
            plan.key === "FREE" && isDowngradeToFree && showDowngradeWarning;
          return (
            <PlanOptionRow
              key={plan.key}
              plan={plan}
              interval={interval}
              state={state}
              showMostPopular={showMostPopular}
              showOverLimits={showOverLimits}
              compact={compact}
              onSelect={onTargetPlanChange}
            />
          );
        })}
      </div>

      {errorKey ? (
        <AlertMessage tone="error" title={t(errorKey)}>
          <p className="text-sm">{t("billing.actions.tryAgain")}</p>
        </AlertMessage>
      ) : null}
    </div>
  );
};

export const FlowNote = ({ noteKey }: { noteKey: TranslationKey | null }) => {
  const t = useTranslation();
  if (!noteKey) return null;
  return (
    <AlertMessage tone="neutral" role="status" className="mb-0 rounded-lg">
      <p>{t(noteKey)}</p>
    </AlertMessage>
  );
};

export const EnterpriseContactLink = ({
  compact = false,
}: {
  compact?: boolean;
}) => {
  const t = useTranslation();
  return (
    <a
      href={resolveEnterpriseContactHref()}
      rel="noopener noreferrer"
      className={cn(
        "text-text-3 underline-offset-4 transition-colors hover:text-text-2 hover:underline",
        compact ? "text-sm" : "text-xs",
      )}
    >
      {t("billing.modal.changePlan.enterpriseFooterLink")}
    </a>
  );
};
