import { graphql } from "@/lib/graphql";

export const StartWorkspaceCheckoutMutation = graphql(`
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
