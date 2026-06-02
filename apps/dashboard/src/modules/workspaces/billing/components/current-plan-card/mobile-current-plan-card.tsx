import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { BillingStatusBadge } from "@/modules/workspaces/billing/components/billing-status-badge";
import { ManageBillingButton } from "@/modules/workspaces/billing/components/current-plan-card/manage-billing-button";
import { PlanCardField } from "@/modules/workspaces/billing/components/current-plan-card/plan-card-field";
import type {
  CurrentPlanBillingStatus,
  CurrentPlanCardViewModel,
} from "@/modules/workspaces/billing/components/current-plan-card/types";

export const MobileCurrentPlanCard = ({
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
    <div className="flex flex-col gap-4 px-4 py-4 md:hidden">
      <div className="flex items-center gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-heading text-lg font-semibold leading-none">
            {viewModel.planDisplayName}
          </span>
          <BillingStatusBadge
            status={billing.subscriptionStatus}
            cancelAtPeriodEnd={billing.cancelAtPeriodEnd}
            cancelAtDateLabel={viewModel.periodEndLabel}
          />
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-4">
        <PlanCardField label={t("billing.card.columns.price")}>
          {viewModel.mobilePriceText}
        </PlanCardField>
        <PlanCardField label={t("billing.card.columns.billing")}>
          {viewModel.mobileBillingText}
        </PlanCardField>
      </dl>

      {viewModel.isFree ? (
        <Button
          type="button"
          className="w-full"
          onClick={onChangePlanClick}
          disabled={viewModel.mobilePrimaryDisabled}
          aria-describedby={viewModel.mobilePrimaryHelperId}
        >
          {viewModel.mobilePrimaryLabel}
        </Button>
      ) : (
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            className="w-full"
            onClick={onChangePlanClick}
            disabled={changePlanDisabled}
            aria-describedby={viewModel.changePlanHelperId}
          >
            {t("billing.actions.changePlan")}
          </Button>
          {viewModel.ctas.showManageBilling ? (
            <ManageBillingButton
              className="w-full"
              disabled={manageBillingDisabled}
              helperId={viewModel.manageBillingHelperId}
              managing={managingBilling}
              onClick={onManageBillingClick}
            />
          ) : null}
        </div>
      )}
    </div>
  );
};
