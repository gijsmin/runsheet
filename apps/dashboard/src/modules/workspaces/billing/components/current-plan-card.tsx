import { useTranslation } from "@runsheet/i18n";
import { Card, CardContent } from "@runsheet/ui/components/ui/card";
import type { PlanCatalogEntry } from "@/modules/workspaces/billing/api/use-plan-catalog";
import type { WorkspaceBillingRecord } from "@/modules/workspaces/billing/api/use-workspace-billing";
import { DesktopCurrentPlanFields } from "@/modules/workspaces/billing/components/current-plan-card/desktop-current-plan-fields";
import { DesktopCurrentPlanHeader } from "@/modules/workspaces/billing/components/current-plan-card/desktop-current-plan-header";
import { MobileCurrentPlanCard } from "@/modules/workspaces/billing/components/current-plan-card/mobile-current-plan-card";
import { PendingChangeNotice } from "@/modules/workspaces/billing/components/pending-change-notice";
import { buildCurrentPlanCardViewModel } from "@/modules/workspaces/billing/lib/current-plan-card-view-model";

type Props = {
  billing: WorkspaceBillingRecord;
  /** Plan catalog entry for the workspace's current plan, when available. */
  currentPlan: PlanCatalogEntry | null;
  /** Pending plan label resolved from the catalog, when scheduled. */
  pendingPlanLabel: string | null;
  onChangePlanClick: () => void;
  onManageBillingClick: () => void;
  changePlanDisabled?: boolean;
  manageBillingDisabled?: boolean;
  managingBilling?: boolean;
  helperId?: string;
};

export const CurrentPlanCard = ({
  billing,
  currentPlan,
  pendingPlanLabel,
  onChangePlanClick,
  onManageBillingClick,
  changePlanDisabled = false,
  manageBillingDisabled = false,
  managingBilling = false,
  helperId,
}: Props) => {
  const t = useTranslation();
  const viewModel = buildCurrentPlanCardViewModel({
    billing,
    currentPlan,
    changePlanDisabled,
    manageBillingDisabled,
    helperId,
  });

  return (
    <section
      className="flex flex-col gap-3 md:gap-4"
      aria-labelledby="billing-current-plan-heading"
    >
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h2
          id="billing-current-plan-heading"
          className="text-sm font-medium text-foreground"
        >
          {t("billing.currentPlan.title")}
        </h2>
        <p className="text-xs text-text-3">
          {t("billing.currentPlan.subtitle")}
        </p>
      </div>

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <MobileCurrentPlanCard
            billing={billing}
            viewModel={viewModel}
            changePlanDisabled={changePlanDisabled}
            manageBillingDisabled={manageBillingDisabled}
            managingBilling={managingBilling}
            onChangePlanClick={onChangePlanClick}
            onManageBillingClick={onManageBillingClick}
          />
          <DesktopCurrentPlanHeader
            billing={billing}
            viewModel={viewModel}
            changePlanDisabled={changePlanDisabled}
            manageBillingDisabled={manageBillingDisabled}
            managingBilling={managingBilling}
            onChangePlanClick={onChangePlanClick}
            onManageBillingClick={onManageBillingClick}
          />
          <DesktopCurrentPlanFields viewModel={viewModel} />

          {pendingPlanLabel && viewModel.pendingEffectiveLabel ? (
            <div className="border-border-1 border-t px-5 py-4">
              <PendingChangeNotice
                planLabel={pendingPlanLabel}
                effectiveAtLabel={viewModel.pendingEffectiveLabel}
              />
            </div>
          ) : null}
        </CardContent>
      </Card>
    </section>
  );
};
