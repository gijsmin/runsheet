import { WorkspaceBillingUsageFragment } from "@/graphql/fragments/workspace-billing-usage";
import { graphql } from "@/lib/graphql";

const WorkspaceBillingUsageQueryDocument = graphql(
  `
    query WorkspaceBillingUsage($workspaceId: ID!) {
      workspaceBillingUsage(workspaceId: $workspaceId) {
        ...WorkspaceBillingUsageFields
      }
    }
  `,
  [WorkspaceBillingUsageFragment],
);

export const WorkspaceBillingUsageQuery = graphql.persisted<
  typeof WorkspaceBillingUsageQueryDocument
>("WorkspaceBillingUsage", WorkspaceBillingUsageQueryDocument);
