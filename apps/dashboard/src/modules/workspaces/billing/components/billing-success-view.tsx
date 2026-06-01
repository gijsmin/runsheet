import type { PlanCatalogEntry } from "@/modules/workspaces/billing/api/use-plan-catalog";
import type { WorkspaceBillingRecord } from "@/modules/workspaces/billing/api/use-workspace-billing";
import type { InvoiceRecord } from "@/modules/workspaces/billing/api/use-workspace-billing-invoices";
import { BillingSuccessConfirmed } from "@/modules/workspaces/billing/components/billing-success-confirmed";
import { BillingSuccessPending } from "@/modules/workspaces/billing/components/billing-success-pending";

export type BillingSuccessStatus = "confirmed" | "pending" | "timeout";

type BillingSuccessViewProps = {
  workspaceSlug: string;
  workspaceName: string;
  billing: WorkspaceBillingRecord;
  currentPlan: PlanCatalogEntry | null;
  pendingDisplayPlan: PlanCatalogEntry | null;
  latestInvoice: InvoiceRecord | null;
  status: BillingSuccessStatus;
  onRefresh: () => void;
  onGoToBillingSettings: () => void;
};

/**
 * Billing checkout-return view. Dispatches between confirmed and
 * pending (with optional timed-out variant) presentational surfaces
 * from already-resolved props. The matching container
 * `BillingSuccessPage` owns the poller reducer, GraphQL hooks, and
 * navigation side effects.
 */
export const BillingSuccessView = ({
  workspaceSlug,
  workspaceName,
  billing,
  currentPlan,
  pendingDisplayPlan,
  latestInvoice,
  status,
  onRefresh,
  onGoToBillingSettings,
}: BillingSuccessViewProps) => {
  if (status === "confirmed") {
    return (
      <BillingSuccessConfirmed
        workspaceSlug={workspaceSlug}
        workspaceName={workspaceName}
        billing={billing}
        currentPlan={currentPlan}
        latestInvoice={latestInvoice}
        onGoToBillingSettings={onGoToBillingSettings}
      />
    );
  }

  return (
    <BillingSuccessPending
      workspaceSlug={workspaceSlug}
      workspaceName={workspaceName}
      billing={billing}
      displayPlan={pendingDisplayPlan}
      timedOut={status === "timeout"}
      onRefresh={onRefresh}
      onGoToBillingSettings={onGoToBillingSettings}
    />
  );
};
