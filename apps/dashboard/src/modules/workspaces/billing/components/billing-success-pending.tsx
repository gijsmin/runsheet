import { useTranslation } from "@runsheet/i18n";
import { Link } from "@tanstack/react-router";
import type { PlanCatalogEntry } from "@/modules/workspaces/billing/api/use-plan-catalog";
import type { WorkspaceBillingRecord } from "@/modules/workspaces/billing/api/use-workspace-billing";
import { BillingSuccessSurface } from "@/modules/workspaces/billing/components/billing-success-surface";
import { getPlanNameKey } from "@/modules/workspaces/billing/lib/billing-pricing-config";
import type { PlanKey } from "@/modules/workspaces/billing/lib/change-plan-modal-target";
import { formatPlanPrice } from "@/modules/workspaces/billing/lib/format-plan-price";

type Props = {
  workspaceSlug: string;
  workspaceName: string;
  billing: WorkspaceBillingRecord;
  displayPlan: PlanCatalogEntry | null;
  timedOut: boolean;
  onRefresh: () => void;
  onGoToBillingSettings: () => void;
};

export const BillingSuccessPending = ({
  workspaceSlug,
  workspaceName,
  billing,
  displayPlan,
  timedOut,
  onRefresh,
  onGoToBillingSettings,
}: Props) => {
  const t = useTranslation();
  const planKey = (displayPlan?.key ?? billing.planKey) as PlanKey;
  const planLabel = t(getPlanNameKey(planKey));
  const interval = billing.pendingInterval ?? billing.billingInterval ?? null;
  const intervalText = intervalLabel(interval, t);
  const planPriceLabel = planMonthlyPriceLabel(displayPlan, interval, t);
  const billingSummary = planPriceLabel
    ? `${intervalText} · ${planPriceLabel}`
    : intervalText;

  const desktopRows = [
    { label: t("billing.success.detail.plan"), value: planLabel },
    {
      label: t("billing.success.detail.billingInterval"),
      value: intervalText,
    },
    {
      label: t("billing.success.detail.amountPaid"),
      value: t("billing.success.detail.pendingAmount"),
    },
    {
      label: t("billing.success.detail.currentPeriodEnd"),
      value: t("billing.success.detail.pendingDate"),
    },
    { label: t("billing.success.detail.workspace"), value: workspaceName },
  ];
  const mobileRows = [
    { label: t("billing.success.mobile.plan"), value: planLabel },
    { label: t("billing.success.mobile.billing"), value: billingSummary },
    {
      label: t("billing.success.mobile.periodEnd"),
      value: t("billing.success.detail.pendingDate"),
    },
  ];

  return (
    <BillingSuccessSurface
      ariaLive="polite"
      body={
        <>
          {t("billing.success.pending.body")}
          {timedOut ? <> {t("billing.success.pending.timeoutHelper")}</> : null}
        </>
      }
      desktopRows={desktopRows}
      footer={t("billing.success.stripeFooter")}
      mobileRows={mobileRows}
      primaryAction={
        timedOut
          ? {
              label: t("billing.actions.refresh"),
              onClick: onRefresh,
            }
          : {
              label: t("billing.actions.continueToWorkspace"),
              node: <Link params={{ workspaceSlug }} to="/$workspaceSlug" />,
              showArrow: true,
            }
      }
      secondaryAction={{
        label: t("billing.actions.goToBillingSettings"),
        onClick: onGoToBillingSettings,
      }}
      title={t("billing.success.pending.title")}
      tone="pending"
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
