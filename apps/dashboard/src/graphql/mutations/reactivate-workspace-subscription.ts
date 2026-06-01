import { WorkspaceBillingFragment } from "@/graphql/fragments/workspace-billing";
import { graphql } from "@/lib/graphql";

export const ReactivateWorkspaceSubscriptionMutation = graphql(
  `
    mutation ReactivateWorkspaceSubscription($workspaceId: ID!) {
      reactivateWorkspaceSubscription(workspaceId: $workspaceId) {
        ...WorkspaceBillingFields
      }
    }
  `,
  [WorkspaceBillingFragment],
);
