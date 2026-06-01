import { WorkspaceBillingFragment } from "@/graphql/fragments/workspace-billing";
import { graphql } from "@/lib/graphql";

export const ChangeWorkspaceSubscriptionPlanMutation = graphql(
  `
    mutation ChangeWorkspaceSubscriptionPlan(
      $workspaceId: ID!
      $planKey: PlanKey!
      $interval: BillingInterval!
    ) {
      changeWorkspaceSubscriptionPlan(
        workspaceId: $workspaceId
        planKey: $planKey
        interval: $interval
      ) {
        ...WorkspaceBillingFields
      }
    }
  `,
  [WorkspaceBillingFragment],
);
