import { useTranslation } from "@runsheet/i18n";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { Button } from "@runsheet/ui/components/ui/button";
import { BillingStatusBadge } from "@/modules/workspaces/billing/components/billing-status-badge";
import { ManageBillingButton } from "@/modules/workspaces/billing/components/current-plan-card/manage-billing-button";
import type {
  CurrentPlanBillingStatus,
  CurrentPlanCardViewModel,
} from "@/modules/workspaces/billing/components/current-plan-card/types";

export const DesktopCurrentPlanHeader = ({
  billing,
  viewModel,
  changePlanDisabled,
  manageBillingDisabled,
  managingBilling,
  onChangePlanClick,
  onManageBillingClick,
}: {
  billing: CurrentPlanBillingStatus;
  viewModel: CurrentPlanCardViewModel;
  changePlanDisabled: boolean;
  manageBillingDisabled: boolean;
  managingBilling: boolean;
  onChangePlanClick: () => void;
  onManageBillingClick: () => void;
}) => {
  const t = useTranslation();
  return (
    <div className="hidden flex-col gap-3 px-4 py-4 md:flex md:flex-row md:items-center md:justify-between md:px-5 md:py-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-heading text-lg font-semibold leading-none md:text-xl">
          {viewModel.planDisplayName}
        </span>
        <BillingStatusBadge
          status={billing.subscriptionStatus}
          cancelAtPeriodEnd={billing.cancelAtPeriodEnd}
          cancelAtDateLabel={viewModel.periodEndLabel}
        />
        {viewModel.ctas.showIntervalBadge && viewModel.intervalLabel ? (
          <Badge variant="outline" className="font-normal">
            {viewModel.intervalLabel}
          </Badge>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {viewModel.ctas.showManageBilling ? (
          <ManageBillingButton
            size="sm"
            disabled={manageBillingDisabled}
            helperId={viewModel.manageBillingHelperId}
            managing={managingBilling}
            onClick={onManageBillingClick}
          />
        ) : null}
        <Button
          type="button"
          size="sm"
          onClick={onChangePlanClick}
          disabled={changePlanDisabled}
          aria-describedby={viewModel.changePlanHelperId}
        >
          {viewModel.isFree
            ? t("billing.actions.upgradePlan")
            : t("billing.actions.changePlan")}
        </Button>
      </div>
    </div>
  );
};
