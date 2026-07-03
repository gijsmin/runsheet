import { graphql } from "@/lib/graphql";

const StartWorkspaceCheckoutMutationDocument = graphql(`
  mutation StartWorkspaceCheckout(
    $workspaceId: ID!
    $planKey: PlanKey!
    $interval: BillingInterval!
  ) {
    startWorkspaceCheckout(
      workspaceId: $workspaceId
      planKey: $planKey
      interval: $interval
    ) {
      checkoutUrl
    }
  }
`);

export const StartWorkspaceCheckoutMutation = graphql.persisted<
  typeof StartWorkspaceCheckoutMutationDocument
>("StartWorkspaceCheckout", StartWorkspaceCheckoutMutationDocument);
