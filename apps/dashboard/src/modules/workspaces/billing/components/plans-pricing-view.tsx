import { useTranslation } from "@runsheet/i18n";
import { useIsMobile } from "@runsheet/ui/hooks/use-mobile";
import type { PlanCatalogEntry } from "@/modules/workspaces/billing/api/use-plan-catalog";
import { BillingIntervalToggle } from "@/modules/workspaces/billing/components/billing-interval-toggle";
import { ChangePlanModal } from "@/modules/workspaces/billing/components/change-plan-modal";
import { EnterprisePlanCard } from "@/modules/workspaces/billing/components/enterprise-plan-card";
import { FeatureComparisonAccordion } from "@/modules/workspaces/billing/components/feature-comparison-accordion";
import { FeatureComparisonTable } from "@/modules/workspaces/billing/components/feature-comparison-table";
import { PlanCard } from "@/modules/workspaces/billing/components/plan-card";
import type { PlanKey } from "@/modules/workspaces/billing/lib/change-plan-modal-target";
import { resolveEnterpriseContactHref } from "@/modules/workspaces/billing/lib/enterprise-contact";
import { planCardCtaState } from "@/modules/workspaces/billing/lib/plan-card-cta-state";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";

type BillingInterval = "MONTHLY" | "YEARLY";

type PlansPricingViewProps = {
  workspace: ActiveWorkspace;
  plans: readonly PlanCatalogEntry[];
  planList: readonly PlanCatalogEntry[];
  currentPlan: PlanKey;
  currentPlanEntry: PlanCatalogEntry | null;
  targetPlanEntry: PlanCatalogEntry | null;
  modalTarget: PlanKey | null;
  onModalTargetChange: (target: PlanKey | null) => void;
  interval: BillingInterval;
  onIntervalChange: (next: BillingInterval) => void;
  currentInterval: BillingInterval | null;
  proSavings: number;
  onChangePlanSuccess: () => void;
};

/**
 * Settings → Plans & Pricing view. Renders the plan grid, enterprise card,
 * comparison section, and change-plan modal from resolved props. The matching
 * container `PlansPricingPage` owns GraphQL hooks, state, and error/loading
 * branches.
 */
export const PlansPricingView = ({
  workspace,
  plans,
  planList,
  currentPlan,
  currentPlanEntry,
  targetPlanEntry,
  modalTarget,
  onModalTargetChange,
  interval,
  onIntervalChange,
  currentInterval,
  proSavings,
  onChangePlanSuccess,
}: PlansPricingViewProps) => {
  const t = useTranslation();
  const isMobile = useIsMobile();

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <section className="flex flex-col gap-5 md:hidden">
        <div className="flex flex-col gap-3">
          <h1 className="font-heading text-3xl font-semibold leading-tight text-foreground">
            {t("billing.plansPricing.heroTitle")}
          </h1>
          <p className="text-base leading-relaxed text-text-2">
            {t("billing.plansPricing.heroSubtitle")}
          </p>
        </div>
        <BillingIntervalToggle
          value={interval}
          onChange={onIntervalChange}
          yearlySavingsPercent={proSavings}
          className="w-full"
        />
      </section>

      <div className="hidden items-center justify-between md:flex">
        <p className="text-sm text-text-2">
          {t("billing.plansPricing.tagline")}
        </p>
        <BillingIntervalToggle
          value={interval}
          onChange={onIntervalChange}
          yearlySavingsPercent={proSavings}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-4">
        {planList.map((plan) => {
          const cta = planCardCtaState({
            card: plan.key as PlanKey,
            current: currentPlan,
            permissions: workspace.permissions,
          });
          const highlight = plan.key === "PRO";
          return (
            <PlanCard
              key={plan.key}
              plan={plan}
              interval={interval}
              cta={cta}
              onCtaClick={() => {
                if (cta.targetPlan) onModalTargetChange(cta.targetPlan);
              }}
              highlight={highlight}
            />
          );
        })}
      </div>

      <EnterprisePlanCard
        contactHref={resolveEnterpriseContactHref()}
        isCurrent={currentPlan === "ENTERPRISE"}
      />

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-lg font-medium">
          {t("billing.plansPricing.comparisonTitle")}
        </h2>
        {isMobile ? <FeatureComparisonAccordion /> : <FeatureComparisonTable />}
        <p className="text-xs text-text-3">
          {t("billing.plansPricing.unlimitedNote")}
        </p>
      </section>

      <ChangePlanModal
        open={modalTarget !== null}
        onOpenChange={(open) => {
          if (!open) onModalTargetChange(null);
        }}
        workspaceId={workspace.id}
        plans={plans}
        currentPlan={currentPlanEntry}
        targetPlan={targetPlanEntry}
        onTargetPlanChange={onModalTargetChange}
        currentInterval={currentInterval}
        initialInterval={interval}
        onSuccess={onChangePlanSuccess}
      />
    </div>
  );
};
