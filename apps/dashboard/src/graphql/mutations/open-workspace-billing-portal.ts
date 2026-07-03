import { graphql } from "@/lib/graphql";

const OpenWorkspaceBillingPortalMutationDocument = graphql(`
  mutation OpenWorkspaceBillingPortal($workspaceId: ID!) {
    openWorkspaceBillingPortal(workspaceId: $workspaceId) {
      portalUrl
    }
  }
`);

export const OpenWorkspaceBillingPortalMutation = graphql.persisted<
  typeof OpenWorkspaceBillingPortalMutationDocument
>("OpenWorkspaceBillingPortal", OpenWorkspaceBillingPortalMutationDocument);
