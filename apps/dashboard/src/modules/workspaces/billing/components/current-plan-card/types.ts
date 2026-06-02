import type { WorkspaceBillingRecord } from "@/modules/workspaces/billing/api/use-workspace-billing";
import type { buildCurrentPlanCardViewModel } from "@/modules/workspaces/billing/lib/current-plan-card-view-model";

export type CurrentPlanCardViewModel = ReturnType<
  typeof buildCurrentPlanCardViewModel
>;

export type CurrentPlanBillingStatus = Pick<
  WorkspaceBillingRecord,
  "subscriptionStatus" | "cancelAtPeriodEnd"
>;
