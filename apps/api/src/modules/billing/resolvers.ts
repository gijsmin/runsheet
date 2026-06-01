import type { MutationResolvers, QueryResolvers } from "@generated/resolvers";
import { cancelWorkspaceSubscriptionResolver } from "./mutations/cancel-workspace-subscription";
import { changeWorkspaceSubscriptionPlanResolver } from "./mutations/change-workspace-subscription-plan";
import { openWorkspaceBillingPortalResolver } from "./mutations/open-workspace-billing-portal";
import { reactivateWorkspaceSubscriptionResolver } from "./mutations/reactivate-workspace-subscription";
import { startWorkspaceCheckoutResolver } from "./mutations/start-workspace-checkout";
import { planCatalogResolver } from "./queries/plan-catalog";
import { planDowngradeOverrunResolver } from "./queries/plan-downgrade-overrun";
import { workspaceBillingResolver } from "./queries/workspace-billing";
import { workspaceBillingInvoicesResolver } from "./queries/workspace-billing-invoices";
import { workspaceBillingUsageResolver } from "./queries/workspace-billing-usage";

type BillingQueryKey =
  | "workspaceBilling"
  | "workspaceBillingUsage"
  | "planDowngradeOverrun"
  | "workspaceBillingInvoices"
  | "planCatalog";

export const billingQueryResolvers = {
  workspaceBilling: workspaceBillingResolver,
  workspaceBillingUsage: workspaceBillingUsageResolver,
  planDowngradeOverrun: planDowngradeOverrunResolver,
  workspaceBillingInvoices: workspaceBillingInvoicesResolver,
  planCatalog: planCatalogResolver,
} satisfies Pick<QueryResolvers, BillingQueryKey>;

type BillingMutationKey =
  | "startWorkspaceCheckout"
  | "openWorkspaceBillingPortal"
  | "changeWorkspaceSubscriptionPlan"
  | "cancelWorkspaceSubscription"
  | "reactivateWorkspaceSubscription";

export const billingMutationResolvers = {
  startWorkspaceCheckout: startWorkspaceCheckoutResolver,
  openWorkspaceBillingPortal: openWorkspaceBillingPortalResolver,
  changeWorkspaceSubscriptionPlan: changeWorkspaceSubscriptionPlanResolver,
  cancelWorkspaceSubscription: cancelWorkspaceSubscriptionResolver,
  reactivateWorkspaceSubscription: reactivateWorkspaceSubscriptionResolver,
} satisfies Pick<MutationResolvers, BillingMutationKey>;
