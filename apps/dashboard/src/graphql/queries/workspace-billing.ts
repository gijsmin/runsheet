import { WorkspaceBillingFragment } from "@/graphql/fragments/workspace-billing";
import { graphql } from "@/lib/graphql";

export const WorkspaceBillingQuery = graphql(
  `
    query WorkspaceBilling($workspaceId: ID!) {
      workspaceBilling(workspaceId: $workspaceId) {
        ...WorkspaceBillingFields
      }
    }
  `,
  [WorkspaceBillingFragment],
);
