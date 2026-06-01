import { graphql } from "@/lib/graphql";

export const OpenWorkspaceBillingPortalMutation = graphql(`
  mutation OpenWorkspaceBillingPortal($workspaceId: ID!) {
    openWorkspaceBillingPortal(workspaceId: $workspaceId) {
      portalUrl
    }
  }
`);
