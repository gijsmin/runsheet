import type { AppError } from "@/lib/app-error";
import type { PlanCatalogEntry } from "@/modules/workspaces/billing/api/use-plan-catalog";
import type { WorkspaceBillingRecord } from "@/modules/workspaces/billing/api/use-workspace-billing";
import type { InvoiceRecord } from "@/modules/workspaces/billing/api/use-workspace-billing-invoices";
import type { WorkspaceBillingUsageRecord } from "@/modules/workspaces/billing/api/use-workspace-billing-usage";
import { CancelingNotice } from "@/modules/workspaces/billing/components/canceling-notice";
import { ChangePlanModal } from "@/modules/workspaces/billing/components/change-plan-modal";
import { CurrentPlanCard } from "@/modules/workspaces/billing/components/current-plan-card";
import { FreeLimitsReachingBanner } from "@/modules/workspaces/billing/components/free-limits-reaching-banner";
import { OverLimitBanner } from "@/modules/workspaces/billing/components/over-limit-banner";
import { PastDueBanner } from "@/modules/workspaces/billing/components/past-due-banner";
import { PaymentAndInvoicesSection } from "@/modules/workspaces/billing/components/payment-and-invoices-section";
import { PortalRetryAlert } from "@/modules/workspaces/billing/components/portal-retry-alert";
import { ReadOnlyBillingNotice } from "@/modules/workspaces/billing/components/read-only-billing-notice";
import { UsageSummaryPanel } from "@/modules/workspaces/billing/components/usage-summary-panel";
import type { PlanKey } from "@/modules/workspaces/billing/lib/change-plan-modal-target";
import type { BillingBanner } from "@/modules/workspaces/billing/lib/format-status-banner";
import type { UsageLimitRowViewModel } from "@/modules/workspaces/billing/lib/usage-limit-rows";

type BillingSettingsViewProps = {
  workspaceId: string;
  workspaceSlug: string;
  billing: WorkspaceBillingRecord;
  usage: WorkspaceBillingUsageRecord;
  plans: readonly PlanCatalogEntry[];
  currentPlan: PlanCatalogEntry | null;
  pendingPlanLabel: string | null;
  usageRows: UsageLimitRowViewModel[];
  banners: readonly BillingBanner[];
  cancelAtDateLabel: string | null;
  nextRetryLabel: string | null;
  readOnly: boolean;
  canSeeInvoices: boolean;
  helperId: string;
  invoices: InvoiceRecord[];
  invoicesFetching: boolean;
  invoicesHasNextPage: boolean;
  invoicesError: AppError | null;
  onInvoicesLoadMore: () => void;
  onInvoicesRetry: () => void;
  changePlanTarget: PlanKey | null;
  onChangePlanTargetChange: (target: PlanKey | null) => void;
  changePlanTargetEntry: PlanCatalogEntry | null;
  changePlanDisabled: boolean;
  manageBillingDisabled: boolean;
  reactivateDisabled: boolean;
  freeLimitsUpgradeDisabled: boolean;
  overLimitUpgradeDisabled: boolean;
  overLimitContactHref: string | undefined;
  portalRetryVisible: boolean;
  portalFetching: boolean;
  reactivateFetching: boolean;
  onManageBilling: () => void;
  onReactivate: () => void;
  onPrimaryChangePlan: () => void;
  onFreeLimitsUpgrade: () => void;
  onOverLimitUpgrade: () => void;
  onChangePlanSuccess: () => void;
};

/**
 * Settings → Billing view. Renders the banner stack, current plan card,
 * usage panel, payments & invoices section, and change-plan modal from
 * resolved props. The matching container `BillingSettingsPage` owns all
 * GraphQL hooks, portal/reactivate mutations, banner classification, and
 * permission derivation.
 */
export const BillingSettingsView = ({
  workspaceId,
  workspaceSlug,
  billing,
  usage,
  plans,
  currentPlan,
  pendingPlanLabel,
  usageRows,
  banners,
  cancelAtDateLabel,
  nextRetryLabel,
  readOnly,
  canSeeInvoices,
  helperId,
  invoices,
  invoicesFetching,
  invoicesHasNextPage,
  invoicesError,
  onInvoicesLoadMore,
  onInvoicesRetry,
  changePlanTarget,
  onChangePlanTargetChange,
  changePlanTargetEntry,
  changePlanDisabled,
  manageBillingDisabled,
  reactivateDisabled,
  freeLimitsUpgradeDisabled,
  overLimitUpgradeDisabled,
  overLimitContactHref,
  portalRetryVisible,
  portalFetching,
  reactivateFetching,
  onManageBilling,
  onReactivate,
  onPrimaryChangePlan,
  onFreeLimitsUpgrade,
  onOverLimitUpgrade,
  onChangePlanSuccess,
}: BillingSettingsViewProps) => (
  <div className="flex flex-col gap-6">
    {banners.includes("past_due") ? (
      <PastDueBanner
        nextRetryLabel={nextRetryLabel}
        onUpdatePaymentMethod={onManageBilling}
        onOpenBillingPortal={onManageBilling}
        updating={portalFetching}
        disabled={manageBillingDisabled}
        helperId={helperId}
      />
    ) : null}
    {banners.includes("over_limit") ? (
      <OverLimitBanner
        currentPlanKey={billing.planKey}
        onUpgradeClick={onOverLimitUpgrade}
        contactHref={overLimitContactHref}
        disabled={overLimitUpgradeDisabled}
        helperId={helperId}
      />
    ) : null}
    {banners.includes("free_limits_reaching") ? (
      <FreeLimitsReachingBanner
        onUpgradeClick={onFreeLimitsUpgrade}
        disabled={freeLimitsUpgradeDisabled}
        helperId={helperId}
      />
    ) : null}
    {banners.includes("canceling") ? (
      <CancelingNotice
        cancelAtDateLabel={cancelAtDateLabel}
        onReactivate={billing.planKey !== "FREE" ? onReactivate : undefined}
        reactivating={reactivateFetching}
        reactivateDisabled={reactivateDisabled}
        helperId={reactivateDisabled ? helperId : undefined}
      />
    ) : null}
    {portalRetryVisible ? (
      <PortalRetryAlert onRetry={onManageBilling} retrying={portalFetching} />
    ) : null}
    {readOnly ? <ReadOnlyBillingNotice helperId={helperId} /> : null}

    <CurrentPlanCard
      billing={billing}
      currentPlan={currentPlan}
      pendingPlanLabel={pendingPlanLabel}
      onChangePlanClick={onPrimaryChangePlan}
      onManageBillingClick={onManageBilling}
      changePlanDisabled={changePlanDisabled}
      manageBillingDisabled={manageBillingDisabled}
      managingBilling={portalFetching}
      helperId={helperId}
    />

    <UsageSummaryPanel
      rows={usageRows}
      usagePeriodStart={usage.usagePeriodStart}
      workspaceSlug={workspaceSlug}
    />

    <PaymentAndInvoicesSection
      planKey={billing.planKey}
      workspaceSlug={workspaceSlug}
      canViewInvoices={canSeeInvoices}
      invoices={invoices}
      fetching={invoicesFetching}
      hasNextPage={invoicesHasNextPage}
      error={invoicesError}
      onLoadMore={onInvoicesLoadMore}
      onRetry={onInvoicesRetry}
    />

    <ChangePlanModal
      open={changePlanTarget !== null}
      onOpenChange={(open) => {
        if (!open) onChangePlanTargetChange(null);
      }}
      workspaceId={workspaceId}
      plans={plans}
      currentPlan={currentPlan}
      targetPlan={changePlanTargetEntry}
      onTargetPlanChange={onChangePlanTargetChange}
      currentInterval={billing.billingInterval ?? null}
      onSuccess={onChangePlanSuccess}
    />
  </div>
);
