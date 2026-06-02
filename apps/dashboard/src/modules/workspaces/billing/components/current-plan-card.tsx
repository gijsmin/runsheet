import { useTranslation } from "@runsheet/i18n";
import { PaymentCardBrandIcon } from "@runsheet/ui/components/data-display/payment-card-brand-icon";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { Button } from "@runsheet/ui/components/ui/button";
import { Card, CardContent } from "@runsheet/ui/components/ui/card";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { CreditCardIcon, ExternalLinkIcon } from "lucide-react";
import type { PlanCatalogEntry } from "@/modules/workspaces/billing/api/use-plan-catalog";
import type { WorkspaceBillingRecord } from "@/modules/workspaces/billing/api/use-workspace-billing";
import { BillingStatusBadge } from "@/modules/workspaces/billing/components/billing-status-badge";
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
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={onManageBillingClick}
                    disabled={manageBillingDisabled}
                    aria-describedby={viewModel.manageBillingHelperId}
                    aria-label={`${t("billing.actions.manageBilling")} ${t("billing.card.statusLabel")}`}
                  >
                    {managingBilling ? (
                      <Spinner data-icon="inline-start" />
                    ) : (
                      <CreditCardIcon
                        data-icon="inline-start"
                        aria-hidden="true"
                        className="size-4"
                      />
                    )}
                    {t("billing.actions.manageBilling")}
                    <ExternalLinkIcon
                      data-icon="inline-end"
                      aria-hidden="true"
                      className="size-3"
                    />
                  </Button>
                ) : null}
              </div>
            )}
          </div>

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
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onManageBillingClick}
                  disabled={manageBillingDisabled}
                  aria-describedby={viewModel.manageBillingHelperId}
                  aria-label={`${t("billing.actions.manageBilling")} ${t("billing.card.statusLabel")}`}
                >
                  {managingBilling ? (
                    <Spinner data-icon="inline-start" />
                  ) : (
                    <CreditCardIcon
                      data-icon="inline-start"
                      aria-hidden="true"
                      className="size-4"
                    />
                  )}
                  {t("billing.actions.manageBilling")}
                  <ExternalLinkIcon
                    data-icon="inline-end"
                    aria-hidden="true"
                    className="size-3"
                  />
                </Button>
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

          <dl
            className={[
              "hidden border-border-1 border-t px-5 py-5 md:flex md:flex-nowrap md:items-start md:justify-between md:gap-x-8",
              viewModel.showPaymentRetry
                ? "md:[&>*]:min-w-28"
                : "md:[&>*]:min-w-32",
            ].join(" ")}
          >
            <PlanCardField label={t("billing.card.columns.price")}>
              {viewModel.priceText}
            </PlanCardField>
            <PlanCardField label={t("billing.card.columns.billing")}>
              {viewModel.billingText}
            </PlanCardField>
            <PlanCardField label={t("billing.fields.billedTo")}>
              <span className="break-all">{viewModel.billedToText}</span>
            </PlanCardField>
            <PlanCardField label={t("billing.fields.paymentMethod")}>
              {viewModel.paymentMethodDisplay.kind === "value" ? (
                <>
                  <span
                    aria-hidden="true"
                    className="inline-flex items-center gap-2"
                  >
                    <PaymentCardBrandIcon
                      brand={viewModel.paymentMethodDisplay.brand}
                    />
                    <span>•••• {viewModel.paymentMethodDisplay.last4}</span>
                  </span>
                  <span className="sr-only">
                    {viewModel.paymentMethodDisplay.text}
                  </span>
                </>
              ) : (
                <span>{viewModel.resolvedPaymentMethodText}</span>
              )}
              {viewModel.paymentMethodDisplay.kind === "value" &&
              viewModel.paymentMethodDisplay.expiry ? (
                <span className="block text-xs text-text-3">
                  {viewModel.paymentMethodDisplay.expiry}
                </span>
              ) : null}
            </PlanCardField>
            {viewModel.showPaymentRetry && viewModel.paymentRetryLabel ? (
              <PlanCardField label={t("billing.fields.paymentRetry")}>
                {viewModel.paymentRetryLabel}
              </PlanCardField>
            ) : null}
          </dl>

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

const PlanCardField = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <div className="flex flex-col gap-1">
    <dt className="text-xs font-semibold uppercase tracking-wide text-text-3">
      {label}
    </dt>
    <dd className="text-sm leading-5 text-text-1 md:whitespace-nowrap">
      {children}
    </dd>
  </div>
);
