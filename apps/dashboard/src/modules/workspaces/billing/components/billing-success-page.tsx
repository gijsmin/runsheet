import { useNavigate } from "@tanstack/react-router";
import { useEffect, useReducer } from "react";
import type { PlanCatalogEntry } from "@/modules/workspaces/billing/api/use-plan-catalog";
import { usePlanCatalog } from "@/modules/workspaces/billing/api/use-plan-catalog";
import { useWorkspaceBilling } from "@/modules/workspaces/billing/api/use-workspace-billing";
import { useWorkspaceBillingInvoices } from "@/modules/workspaces/billing/api/use-workspace-billing-invoices";
import { BillingPageSkeleton } from "@/modules/workspaces/billing/components/billing-page-skeleton";
import {
  type BillingSuccessStatus,
  BillingSuccessView,
} from "@/modules/workspaces/billing/components/billing-success-view";
import {
  checkoutPollerInitial,
  checkoutPollerReducer,
  POLL_INTERVAL_MS,
} from "@/modules/workspaces/billing/lib/checkout-return-poller";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";

type Props = {
  workspace: ActiveWorkspace;
};

/** Billing checkout-return container: poller + GraphQL hooks + navigation; delegates rendering to BillingSuccessView. */
export const BillingSuccessPage = ({ workspace }: Props) => {
  const navigate = useNavigate();
  const [pollerState, dispatch] = useReducer(
    checkoutPollerReducer,
    undefined,
    checkoutPollerInitial,
  );

  const billing = useWorkspaceBilling(workspace.id, {
    pollIntervalMs:
      pollerState.status === "polling" ? POLL_INTERVAL_MS : undefined,
  });
  const planCatalog = usePlanCatalog();
  const invoices = useWorkspaceBillingInvoices(workspace.id, { pageSize: 1 });

  const subscriptionStatus = billing.billing?.subscriptionStatus ?? null;

  useEffect(() => {
    if (!subscriptionStatus) return;
    if (pollerState.status !== "polling") return;
    dispatch({ type: "observe", subscriptionStatus });
  }, [subscriptionStatus, pollerState.status]);

  // Emit a structured warning on the user-visible timeout fallback.
  useEffect(() => {
    if (pollerState.status === "timeout") {
      // Structured key matches spec §Billing Success Return Flow.
      // biome-ignore lint/suspicious/noConsole: documented dev/ops warning
      console.warn("billing.checkout_return.pending_timeout");
    }
  }, [pollerState.status]);

  const handleGoToBillingSettings = () => {
    void navigate({
      to: "/$workspaceSlug/settings/billing",
      params: { workspaceSlug: workspace.slug },
      replace: true,
    });
  };

  const handleRefresh = () => {
    dispatch({ type: "manualRefresh" });
    billing.refetch({ requestPolicy: "network-only" });
  };

  if (!billing.billing) {
    return <BillingPageSkeleton />;
  }

  const currentPlan: PlanCatalogEntry | null =
    planCatalog.plans?.find((plan) => plan.key === billing.billing?.planKey) ??
    null;
  const pendingDisplayPlan: PlanCatalogEntry | null =
    planCatalog.plans?.find(
      (plan) =>
        plan.key ===
        (billing.billing?.pendingPlanKey ?? billing.billing?.planKey),
    ) ?? currentPlan;

  const status: BillingSuccessStatus =
    pollerState.status === "done" || subscriptionStatus !== "FREE"
      ? "confirmed"
      : pollerState.status === "timeout"
        ? "timeout"
        : "pending";

  return (
    <BillingSuccessView
      workspaceSlug={workspace.slug}
      workspaceName={workspace.name}
      billing={billing.billing}
      currentPlan={currentPlan}
      pendingDisplayPlan={pendingDisplayPlan}
      latestInvoice={invoices.invoices[0] ?? null}
      status={status}
      onRefresh={handleRefresh}
      onGoToBillingSettings={handleGoToBillingSettings}
    />
  );
};
