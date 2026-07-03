import { WorkspaceBillingFragment } from "@/graphql/fragments/workspace-billing";
import { graphql } from "@/lib/graphql";

const CancelWorkspaceSubscriptionMutationDocument = graphql(
  `
    mutation CancelWorkspaceSubscription($workspaceId: ID!) {
      cancelWorkspaceSubscription(workspaceId: $workspaceId) {
        ...WorkspaceBillingFields
      }
    }
  `,
  [WorkspaceBillingFragment],
);

export const CancelWorkspaceSubscriptionMutation = graphql.persisted<
  typeof CancelWorkspaceSubscriptionMutationDocument
>("CancelWorkspaceSubscription", CancelWorkspaceSubscriptionMutationDocument);
