import { WorkspaceBillingFragment } from "@/graphql/fragments/workspace-billing";
import { graphql } from "@/lib/graphql";

const ReactivateWorkspaceSubscriptionMutationDocument = graphql(
  `
    mutation ReactivateWorkspaceSubscription($workspaceId: ID!) {
      reactivateWorkspaceSubscription(workspaceId: $workspaceId) {
        ...WorkspaceBillingFields
      }
    }
  `,
  [WorkspaceBillingFragment],
);

export const ReactivateWorkspaceSubscriptionMutation = graphql.persisted<
  typeof ReactivateWorkspaceSubscriptionMutationDocument
>(
  "ReactivateWorkspaceSubscription",
  ReactivateWorkspaceSubscriptionMutationDocument,
);
