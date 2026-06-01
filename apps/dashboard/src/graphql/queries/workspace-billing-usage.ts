import { WorkspaceBillingUsageFragment } from "@/graphql/fragments/workspace-billing-usage";
import { graphql } from "@/lib/graphql";

export const WorkspaceBillingUsageQuery = graphql(
  `
    query WorkspaceBillingUsage($workspaceId: ID!) {
      workspaceBillingUsage(workspaceId: $workspaceId) {
        ...WorkspaceBillingUsageFields
      }
    }
  `,
  [WorkspaceBillingUsageFragment],
);
