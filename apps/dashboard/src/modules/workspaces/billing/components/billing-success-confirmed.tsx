import { useTranslation } from "@runsheet/i18n";
import { Link } from "@tanstack/react-router";
import type { PlanCatalogEntry } from "@/modules/workspaces/billing/api/use-plan-catalog";
import type { WorkspaceBillingRecord } from "@/modules/workspaces/billing/api/use-workspace-billing";
import type { InvoiceRecord } from "@/modules/workspaces/billing/api/use-workspace-billing-invoices";
import { BillingSuccessSurface } from "@/modules/workspaces/billing/components/billing-success-surface";
import { getPlanNameKey } from "@/modules/workspaces/billing/lib/billing-pricing-config";
import type { PlanKey } from "@/modules/workspaces/billing/lib/change-plan-modal-target";
import { formatBillingDate } from "@/modules/workspaces/billing/lib/format-billing-date";
import { formatPlanPrice } from "@/modules/workspaces/billing/lib/format-plan-price";

type Props = {
  workspaceSlug: string;
  workspaceName: string;
  billing: WorkspaceBillingRecord;
  currentPlan: PlanCatalogEntry | null;
  latestInvoice: InvoiceRecord | null;
  onGoToBillingSettings: () => void;
};

export const BillingSuccessConfirmed = ({
  workspaceSlug,
  workspaceName,
  billing,
  currentPlan,
  latestInvoice,
  onGoToBillingSettings,
}: Props) => {
  const t = useTranslation();
  const periodEndLabel = formatBillingDate(billing.currentPeriodEnd);
  const planLabel = t(getPlanNameKey(billing.planKey as PlanKey));
  const interval = billing.billingInterval ?? null;
  const intervalText = intervalLabel(interval, t);
  const invoiceAmount = latestInvoice
    ? formatPlanPrice(latestInvoice.amountDueCents, latestInvoice.currency, {
        withExclVat: true,
      })
    : null;
  const planPriceLabel = planMonthlyPriceLabel(currentPlan, interval, t);
  const billingSummary = planPriceLabel
    ? `${intervalText} · ${planPriceLabel}`
    : intervalText;

  const desktopRows = [
    { label: t("billing.success.detail.plan"), value: planLabel },
    {
      label: t("billing.success.detail.billingInterval"),
      value: intervalText,
    },
    ...(invoiceAmount
      ? [
          {
            label: t("billing.success.detail.amountPaid"),
            value: invoiceAmount,
          },
        ]
      : []),
    ...(periodEndLabel
      ? [
          {
            label: t("billing.success.detail.currentPeriodEnd"),
            value: periodEndLabel,
          },
        ]
      : []),
    { label: t("billing.success.detail.workspace"), value: workspaceName },
  ];
  const mobileRows = [
    { label: t("billing.success.mobile.plan"), value: planLabel },
    { label: t("billing.success.mobile.billing"), value: billingSummary },
    ...(periodEndLabel
      ? [
          {
            label: t("billing.success.mobile.periodEnd"),
            value: periodEndLabel,
          },
        ]
      : []),
  ];

  return (
    <BillingSuccessSurface
      body={
        <>
          {t("billing.success.body", { plan: planLabel })}
          {billing.billingEmail ? (
            <>
              {" "}
              {t("billing.success.confirmationEmail", {
                email: billing.billingEmail,
              })}
            </>
          ) : null}
        </>
      }
      desktopRows={desktopRows}
      footer={t("billing.success.stripeFooter")}
      mobileRows={mobileRows}
      primaryAction={{
        label: t("billing.actions.continueToWorkspace"),
        node: <Link params={{ workspaceSlug }} to="/$workspaceSlug" />,
        showArrow: true,
      }}
      secondaryAction={{
        label: t("billing.actions.goToBillingSettings"),
        onClick: onGoToBillingSettings,
      }}
      title={t("billing.success.title")}
      tone="success"
    />
  );
};

const intervalLabel = (
  interval: "MONTHLY" | "YEARLY" | null,
  t: ReturnType<typeof useTranslation>,
): string => {
  if (interval === "MONTHLY") return t("billing.card.interval.monthly");
  if (interval === "YEARLY") return t("billing.card.interval.yearly");
  return t("common.notAvailable");
};

const planMonthlyPriceLabel = (
  plan: PlanCatalogEntry | null,
  interval: "MONTHLY" | "YEARLY" | null,
  t: ReturnType<typeof useTranslation>,
): string | null => {
  if (!plan || plan.key === "ENTERPRISE") return null;
  const amount =
    interval === "YEARLY"
      ? plan.yearlyMonthlyPriceCents
      : plan.monthlyPriceCents;

  return `${formatPlanPrice(amount, plan.currency)}${t(
    "billing.interval.perMonthCompact",
  )}`;
};
