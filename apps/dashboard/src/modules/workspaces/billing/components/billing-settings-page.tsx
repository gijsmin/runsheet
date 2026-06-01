import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { useCallback, useId, useState } from "react";
import { toast } from "sonner";
import { coerceAppError } from "@/lib/app-error";
import { canViewInvoices } from "@/lib/permissions";
import { useOpenWorkspaceBillingPortal } from "@/modules/workspaces/billing/api/use-open-workspace-billing-portal";
import { usePlanCatalog } from "@/modules/workspaces/billing/api/use-plan-catalog";
import { useReactivateWorkspaceSubscription } from "@/modules/workspaces/billing/api/use-reactivate-workspace-subscription";
import { useWorkspaceBilling } from "@/modules/workspaces/billing/api/use-workspace-billing";
import { useWorkspaceBillingInvoices } from "@/modules/workspaces/billing/api/use-workspace-billing-invoices";
import { useWorkspaceBillingUsage } from "@/modules/workspaces/billing/api/use-workspace-billing-usage";
import { BillingPageSkeleton } from "@/modules/workspaces/billing/components/billing-page-skeleton";
import { BillingSettingsView } from "@/modules/workspaces/billing/components/billing-settings-view";
import { resolveBillingOverviewAction } from "@/modules/workspaces/billing/lib/billing-change-plan-flow";
import { mapBillingErrorCode } from "@/modules/workspaces/billing/lib/billing-error-map";
import {
  classifyBillingActionRow,
  isReadOnlyBillingViewer,
} from "@/modules/workspaces/billing/lib/billing-permissions";
import { getPlanNameKey } from "@/modules/workspaces/billing/lib/billing-pricing-config";
import type { PlanKey } from "@/modules/workspaces/billing/lib/change-plan-modal-target";
import { resolveEnterpriseContactHref } from "@/modules/workspaces/billing/lib/enterprise-contact";
import { formatBillingDate } from "@/modules/workspaces/billing/lib/format-billing-date";
import { pickStatusBanners } from "@/modules/workspaces/billing/lib/format-status-banner";
import { navigateToPortal } from "@/modules/workspaces/billing/lib/safe-external-navigate";
import { buildUsageLimitRows } from "@/modules/workspaces/billing/lib/usage-limit-rows";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";

type Props = {
  workspace: ActiveWorkspace;
};

/** Settings → Billing container: GraphQL hooks + portal/reactivate mutations + permissions; delegates rendering to BillingSettingsView. */
export const BillingSettingsPage = ({ workspace }: Props) => {
  const t = useTranslation();
  const helperId = useId();
  const [portalRetry, setPortalRetry] = useState(false);
  const [changePlanTarget, setChangePlanTarget] = useState<PlanKey | null>(
    null,
  );
  const billingQuery = useWorkspaceBilling(workspace.id);
  const usageQuery = useWorkspaceBillingUsage(workspace.id);
  const planCatalogQuery = usePlanCatalog();
  const canSeeInvoices = canViewInvoices(workspace.permissions);
  const invoicesQuery = useWorkspaceBillingInvoices(workspace.id, {
    paused: !canSeeInvoices,
  });
  const portal = useOpenWorkspaceBillingPortal(workspace.id);
  const reactivate = useReactivateWorkspaceSubscription(workspace.id);

  const handleManageBilling = useCallback(async () => {
    setPortalRetry(false);
    try {
      const payload = await portal.mutate();
      const url = payload?.portalUrl;
      if (!url) {
        setPortalRetry(true);
        return;
      }
      const result = navigateToPortal(url);
      if (!result.ok) {
        setPortalRetry(true);
      }
    } catch {
      setPortalRetry(true);
    }
  }, [portal]);

  const handleReactivate = useCallback(async () => {
    try {
      await reactivate.mutate();
      toast.success(t("billing.toast.reactivated"));
    } catch (error) {
      const appError = coerceAppError(error);
      const messageKey = mapBillingErrorCode(appError?.code);
      toast.error(t(messageKey));
    }
  }, [reactivate, t]);

  const billing = billingQuery.billing;
  const usage = usageQuery.usage;
  const fetching =
    (billingQuery.fetching && !billing) || (usageQuery.fetching && !usage);

  if (billingQuery.error && !billing) {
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
                billingQuery.refetch({ requestPolicy: "network-only" })
              }
            >
              {t("billing.actions.tryAgain")}
            </Button>
          </div>
        </div>
      </AlertMessage>
    );
  }

  if (fetching || !billing || !usage) {
    return <BillingPageSkeleton />;
  }

  const currentPlan =
    planCatalogQuery.plans?.find((plan) => plan.key === billing.planKey) ??
    null;
  const pendingPlan = billing.pendingPlanKey
    ? (planCatalogQuery.plans?.find(
        (plan) => plan.key === billing.pendingPlanKey,
      ) ?? null)
    : null;
  const pendingPlanLabel = pendingPlan
    ? t(getPlanNameKey(pendingPlan.key as PlanKey))
    : null;
  const changePlanTargetEntry = changePlanTarget
    ? (planCatalogQuery.plans?.find((plan) => plan.key === changePlanTarget) ??
      null)
    : null;

  const baseUsageRows = buildUsageLimitRows(usage);
  const overLimit = billing.overLimit;
  const usageRows = overLimit
    ? buildUsageLimitRows(usage, { showOverLimitOrdersHelper: true })
    : baseUsageRows;

  const freeLimitsReaching =
    billing.planKey === "FREE" &&
    baseUsageRows.some((row) => row.flag !== "none");

  const banners = pickStatusBanners({
    status: billing.subscriptionStatus,
    overLimit,
    cancelAtPeriodEnd: billing.cancelAtPeriodEnd,
    pendingPlanKey: billing.pendingPlanKey ?? null,
    freeLimitsReaching,
  });

  const cancelAtDateLabel = formatBillingDate(billing.currentPeriodEnd);
  const nextRetryLabel = formatBillingDate(billing.nextPaymentAttemptAt);
  const readOnly = isReadOnlyBillingViewer(workspace.permissions);
  const actions = classifyBillingActionRow(workspace.permissions);
  const currentPlanKey = billing.planKey as PlanKey;
  const currentPlanPrimaryIntent = resolveBillingOverviewAction({
    action: "current_plan_primary",
    currentPlanKey,
    workspaceSlug: workspace.slug,
  });
  const freeLimitsIntent = resolveBillingOverviewAction({
    action: "free_limits_upgrade",
    currentPlanKey,
    workspaceSlug: workspace.slug,
  });
  const overLimitIntent = resolveBillingOverviewAction({
    action: "over_limit_upgrade",
    currentPlanKey,
    workspaceSlug: workspace.slug,
  });
  const plansLoaded = !!planCatalogQuery.plans;
  const openChangePlan = (
    intent: ReturnType<typeof resolveBillingOverviewAction>,
  ) => {
    if (intent.kind === "openChangePlan") {
      setChangePlanTarget(intent.targetPlan);
    }
  };

  return (
    <BillingSettingsView
      workspaceId={workspace.id}
      workspaceSlug={workspace.slug}
      billing={billing}
      usage={usage}
      plans={planCatalogQuery.plans ?? []}
      currentPlan={currentPlan}
      pendingPlanLabel={pendingPlanLabel}
      usageRows={usageRows}
      banners={banners}
      cancelAtDateLabel={cancelAtDateLabel}
      nextRetryLabel={nextRetryLabel}
      readOnly={readOnly}
      canSeeInvoices={canSeeInvoices}
      helperId={helperId}
      invoices={invoicesQuery.invoices}
      invoicesFetching={invoicesQuery.fetching}
      invoicesHasNextPage={invoicesQuery.hasNextPage}
      invoicesError={invoicesQuery.error}
      onInvoicesLoadMore={invoicesQuery.loadMore}
      onInvoicesRetry={invoicesQuery.refetch}
      changePlanTarget={changePlanTarget}
      onChangePlanTargetChange={setChangePlanTarget}
      changePlanTargetEntry={changePlanTargetEntry}
      changePlanDisabled={
        !actions.changePlan.enabled ||
        !plansLoaded ||
        currentPlanPrimaryIntent.kind !== "openChangePlan"
      }
      manageBillingDisabled={!actions.manageBilling.enabled}
      reactivateDisabled={!actions.reactivate.enabled}
      freeLimitsUpgradeDisabled={
        !actions.changePlan.enabled ||
        !plansLoaded ||
        freeLimitsIntent.kind !== "openChangePlan"
      }
      overLimitUpgradeDisabled={
        !actions.changePlan.enabled ||
        !plansLoaded ||
        (overLimitIntent.kind !== "openChangePlan" &&
          overLimitIntent.kind !== "contactSales")
      }
      overLimitContactHref={
        overLimitIntent.kind === "contactSales"
          ? resolveEnterpriseContactHref()
          : undefined
      }
      portalRetryVisible={portalRetry}
      portalFetching={portal.fetching}
      reactivateFetching={reactivate.fetching}
      onManageBilling={handleManageBilling}
      onReactivate={handleReactivate}
      onPrimaryChangePlan={() => openChangePlan(currentPlanPrimaryIntent)}
      onFreeLimitsUpgrade={() => openChangePlan(freeLimitsIntent)}
      onOverLimitUpgrade={() => openChangePlan(overLimitIntent)}
      onChangePlanSuccess={() => {
        billingQuery.refetch({ requestPolicy: "network-only" });
        usageQuery.refetch({ requestPolicy: "network-only" });
      }}
    />
  );
};
