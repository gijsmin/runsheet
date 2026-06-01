import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { useMemo, useState } from "react";
import {
  type PlanCatalogEntry,
  usePlanCatalog,
} from "@/modules/workspaces/billing/api/use-plan-catalog";
import { useWorkspaceBilling } from "@/modules/workspaces/billing/api/use-workspace-billing";
import { BillingPageSkeleton } from "@/modules/workspaces/billing/components/billing-page-skeleton";
import { PlansPricingView } from "@/modules/workspaces/billing/components/plans-pricing-view";
import { SELF_SERVICE_PLAN_KEYS } from "@/modules/workspaces/billing/lib/billing-pricing-config";
import { calculateSavingsPercentage } from "@/modules/workspaces/billing/lib/calculate-savings-percentage";
import type { PlanKey } from "@/modules/workspaces/billing/lib/change-plan-modal-target";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";

type Props = {
  workspace: ActiveWorkspace;
};

type BillingInterval = "MONTHLY" | "YEARLY";

/** Settings → Plans & Pricing container: GraphQL hooks + state; delegates rendering to PlansPricingView. */
export const PlansPricingPage = ({ workspace }: Props) => {
  const t = useTranslation();
  const [interval, setInterval] = useState<BillingInterval>("YEARLY");
  const planCatalog = usePlanCatalog();
  const billing = useWorkspaceBilling(workspace.id);
  const [modalTarget, setModalTarget] = useState<PlanKey | null>(null);

  const planList = useMemo(
    () => orderedPlans(planCatalog.plans ?? []),
    [planCatalog.plans],
  );
  const currentPlan: PlanKey = billing.billing?.planKey ?? "FREE";
  const currentPlanEntry = useMemo(
    () => planCatalog.plans?.find((plan) => plan.key === currentPlan) ?? null,
    [planCatalog.plans, currentPlan],
  );
  const targetPlanEntry = useMemo(
    () =>
      modalTarget
        ? (planCatalog.plans?.find((plan) => plan.key === modalTarget) ?? null)
        : null,
    [planCatalog.plans, modalTarget],
  );

  const proSavings = useMemo(() => {
    const pro = planCatalog.plans?.find((plan) => plan.key === "PRO");
    return pro
      ? calculateSavingsPercentage(
          pro.monthlyPriceCents,
          pro.yearlyMonthlyPriceCents,
        )
      : 0;
  }, [planCatalog.plans]);

  if (planCatalog.fetching && !planCatalog.plans) {
    return <BillingPageSkeleton />;
  }

  if (planCatalog.error && !planCatalog.plans) {
    return (
      <AlertMessage tone="error" title={t("billing.loadFailed.title")}>
        <div className="flex flex-col gap-2">
          <p>{t("billing.loadFailed.body")}</p>
          <div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                planCatalog.refetch({ requestPolicy: "network-only" })
              }
            >
              {t("billing.actions.tryAgain")}
            </Button>
          </div>
        </div>
      </AlertMessage>
    );
  }

  return (
    <PlansPricingView
      workspace={workspace}
      plans={planCatalog.plans ?? []}
      planList={planList}
      currentPlan={currentPlan}
      currentPlanEntry={currentPlanEntry}
      targetPlanEntry={targetPlanEntry}
      modalTarget={modalTarget}
      onModalTargetChange={setModalTarget}
      interval={interval}
      onIntervalChange={setInterval}
      currentInterval={billing.billing?.billingInterval ?? null}
      proSavings={proSavings}
      onChangePlanSuccess={() => {
        billing.refetch({ requestPolicy: "network-only" });
      }}
    />
  );
};

const orderedPlans = (
  plans: readonly PlanCatalogEntry[],
): PlanCatalogEntry[] => {
  const byKey = new Map(plans.map((plan) => [plan.key, plan]));
  return SELF_SERVICE_PLAN_KEYS.flatMap((key) => {
    const plan = byKey.get(key);
    return plan ? [plan] : [];
  });
};
