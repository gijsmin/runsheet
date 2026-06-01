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
import { getPlanNameKey } from "@/modules/workspaces/billing/lib/billing-pricing-config";
import { resolveCurrentPlanCardCtas } from "@/modules/workspaces/billing/lib/billing-settings-cta-layout";
import type { PlanKey } from "@/modules/workspaces/billing/lib/change-plan-modal-target";
import {
  buildCurrentPlanBillingFields,
  formatBillingInterval,
  resolveBillingEmailDisplay,
  resolvePaymentMethodDisplay,
  shouldShowPaymentRetry,
} from "@/modules/workspaces/billing/lib/current-plan-fields";
import { formatBillingDate } from "@/modules/workspaces/billing/lib/format-billing-date";
import { formatPlanPrice } from "@/modules/workspaces/billing/lib/format-plan-price";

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
  const intervalLabel = formatBillingInterval(billing.billingInterval);
  const periodEndLabel = formatBillingDate(billing.currentPeriodEnd);
  const paymentRetryLabel = formatBillingDate(billing.nextPaymentAttemptAt);
  const pendingEffectiveLabel = formatBillingDate(billing.pendingEffectiveAt);
  const isFree = billing.planKey === "FREE";
  const billingEmailDisplay = resolveBillingEmailDisplay(billing);
  const paymentMethodDisplay = resolvePaymentMethodDisplay(billing);
  const showPaymentRetry =
    shouldShowPaymentRetry(billing) && paymentRetryLabel !== null;
  const ctas = resolveCurrentPlanCardCtas({
    planKey: billing.planKey,
    subscriptionStatus: billing.subscriptionStatus,
    cancelAtPeriodEnd: billing.cancelAtPeriodEnd,
  });

  const planDisplayName = t(getPlanNameKey(billing.planKey as PlanKey));

  const priceLabel =
    currentPlan && !isFree && billing.planKey !== "ENTERPRISE"
      ? formatPlanPrice(
          billing.billingInterval === "YEARLY"
            ? currentPlan.yearlyMonthlyPriceCents
            : currentPlan.monthlyPriceCents,
          currentPlan.currency,
        )
      : null;

  const priceText = isFree
    ? t("billing.card.free.price")
    : priceLabel
      ? `${priceLabel} ${t("billing.interval.perMonth")}`
      : t("common.notAvailable");
  const { billingText } = buildCurrentPlanBillingFields({
    planKey: billing.planKey,
    billingInterval: billing.billingInterval,
    paymentMethod:
      paymentMethodDisplay.kind === "value" ? paymentMethodDisplay.text : null,
  });
  const billedToText =
    billingEmailDisplay.kind === "value"
      ? billingEmailDisplay.text
      : billingEmailDisplay.kind === "freeNotRequired"
        ? t("billing.paymentMethod.notRequired")
        : t("common.notAvailable");
  const resolvedPaymentMethodText =
    paymentMethodDisplay.kind === "value"
      ? paymentMethodDisplay.text
      : paymentMethodDisplay.kind === "freeNone"
        ? t("billing.paymentMethod.none")
        : t("billing.paymentMethod.missing");
  const mobilePriceText = isFree
    ? formatPlanPrice(0, currentPlan?.currency ?? "eur")
    : priceText;
  const mobileBillingText = isFree
    ? t("billing.card.free.noCardRequired")
    : billingText;
  const mobilePrimaryDisabled = isFree
    ? changePlanDisabled
    : manageBillingDisabled;
  const mobilePrimaryHelperId = mobilePrimaryDisabled ? helperId : undefined;
  const mobilePrimaryLabel = isFree
    ? t("billing.actions.upgradePlan")
    : t("billing.actions.manageBilling");
  const changePlanHelperId = changePlanDisabled ? helperId : undefined;
  const manageBillingHelperId = manageBillingDisabled ? helperId : undefined;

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
                  {planDisplayName}
                </span>
                <BillingStatusBadge
                  status={billing.subscriptionStatus}
                  cancelAtPeriodEnd={billing.cancelAtPeriodEnd}
                  cancelAtDateLabel={periodEndLabel}
                />
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-4">
              <PlanCardField label={t("billing.card.columns.price")}>
                {mobilePriceText}
              </PlanCardField>
              <PlanCardField label={t("billing.card.columns.billing")}>
                {mobileBillingText}
              </PlanCardField>
            </dl>

            {isFree ? (
              <Button
                type="button"
                className="w-full"
                onClick={onChangePlanClick}
                disabled={mobilePrimaryDisabled}
                aria-describedby={mobilePrimaryHelperId}
              >
                {mobilePrimaryLabel}
              </Button>
            ) : (
              <div className="flex flex-col gap-2">
                <Button
                  type="button"
                  className="w-full"
                  onClick={onChangePlanClick}
                  disabled={changePlanDisabled}
                  aria-describedby={changePlanHelperId}
                >
                  {t("billing.actions.changePlan")}
                </Button>
                {ctas.showManageBilling ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={onManageBillingClick}
                    disabled={manageBillingDisabled}
                    aria-describedby={manageBillingHelperId}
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
                {planDisplayName}
              </span>
              <BillingStatusBadge
                status={billing.subscriptionStatus}
                cancelAtPeriodEnd={billing.cancelAtPeriodEnd}
                cancelAtDateLabel={periodEndLabel}
              />
              {ctas.showIntervalBadge && intervalLabel ? (
                <Badge variant="outline" className="font-normal">
                  {intervalLabel}
                </Badge>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {ctas.showManageBilling ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onManageBillingClick}
                  disabled={manageBillingDisabled}
                  aria-describedby={manageBillingHelperId}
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
                aria-describedby={changePlanHelperId}
              >
                {isFree
                  ? t("billing.actions.upgradePlan")
                  : t("billing.actions.changePlan")}
              </Button>
            </div>
          </div>

          <dl
            className={[
              "hidden border-border-1 border-t px-5 py-5 md:flex md:flex-nowrap md:items-start md:justify-between md:gap-x-8",
              showPaymentRetry ? "md:[&>*]:min-w-28" : "md:[&>*]:min-w-32",
            ].join(" ")}
          >
            <PlanCardField label={t("billing.card.columns.price")}>
              {priceText}
            </PlanCardField>
            <PlanCardField label={t("billing.card.columns.billing")}>
              {billingText}
            </PlanCardField>
            <PlanCardField label={t("billing.fields.billedTo")}>
              <span className="break-all">{billedToText}</span>
            </PlanCardField>
            <PlanCardField label={t("billing.fields.paymentMethod")}>
              {paymentMethodDisplay.kind === "value" ? (
                <>
                  <span
                    aria-hidden="true"
                    className="inline-flex items-center gap-2"
                  >
                    <PaymentCardBrandIcon brand={paymentMethodDisplay.brand} />
                    <span>•••• {paymentMethodDisplay.last4}</span>
                  </span>
                  <span className="sr-only">{paymentMethodDisplay.text}</span>
                </>
              ) : (
                <span>{resolvedPaymentMethodText}</span>
              )}
              {paymentMethodDisplay.kind === "value" &&
              paymentMethodDisplay.expiry ? (
                <span className="block text-xs text-text-3">
                  {paymentMethodDisplay.expiry}
                </span>
              ) : null}
            </PlanCardField>
            {showPaymentRetry && paymentRetryLabel ? (
              <PlanCardField label={t("billing.fields.paymentRetry")}>
                {paymentRetryLabel}
              </PlanCardField>
            ) : null}
          </dl>

          {pendingPlanLabel && pendingEffectiveLabel ? (
            <div className="border-border-1 border-t px-5 py-4">
              <PendingChangeNotice
                planLabel={pendingPlanLabel}
                effectiveAtLabel={pendingEffectiveLabel}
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
