import { WorkspaceBillingFragment } from "@/graphql/fragments/workspace-billing";
import { graphql } from "@/lib/graphql";

const ChangeWorkspaceSubscriptionPlanMutationDocument = graphql(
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

export const ChangeWorkspaceSubscriptionPlanMutation = graphql.persisted<
  typeof ChangeWorkspaceSubscriptionPlanMutationDocument
>(
  "ChangeWorkspaceSubscriptionPlan",
  ChangeWorkspaceSubscriptionPlanMutationDocument,
);
