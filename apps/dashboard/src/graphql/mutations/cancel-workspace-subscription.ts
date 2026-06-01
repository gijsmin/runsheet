import { WorkspaceBillingFragment } from "@/graphql/fragments/workspace-billing";
import { graphql } from "@/lib/graphql";

export const CancelWorkspaceSubscriptionMutation = graphql(
  `
    mutation CancelWorkspaceSubscription($workspaceId: ID!) {
      cancelWorkspaceSubscription(workspaceId: $workspaceId) {
        ...WorkspaceBillingFields
      }
    }
  `,
  [WorkspaceBillingFragment],
);
