import { useTranslation } from "@runsheet/i18n";
import { PaymentCardBrandIcon } from "@runsheet/ui/components/data-display/payment-card-brand-icon";
import { PlanCardField } from "@/modules/workspaces/billing/components/current-plan-card/plan-card-field";
import type { CurrentPlanCardViewModel } from "@/modules/workspaces/billing/components/current-plan-card/types";

export const DesktopCurrentPlanFields = ({
  viewModel,
}: {
  viewModel: CurrentPlanCardViewModel;
}) => {
  const t = useTranslation();
  return (
    <dl
      className={[
        "hidden border-border-1 border-t px-5 py-5 md:flex md:flex-nowrap md:items-start md:justify-between md:gap-x-8",
        viewModel.showPaymentRetry ? "md:[&>*]:min-w-28" : "md:[&>*]:min-w-32",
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
            <span aria-hidden="true" className="inline-flex items-center gap-2">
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
  );
};
