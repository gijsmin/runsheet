import { WorkspaceBillingFragment } from "@/graphql/fragments/workspace-billing";
import { graphql } from "@/lib/graphql";

const WorkspaceBillingQueryDocument = graphql(
  `
    query WorkspaceBilling($workspaceId: ID!) {
      workspaceBilling(workspaceId: $workspaceId) {
        ...WorkspaceBillingFields
      }
    }
  `,
  [WorkspaceBillingFragment],
);

export const WorkspaceBillingQuery = graphql.persisted<
  typeof WorkspaceBillingQueryDocument
>("WorkspaceBilling", WorkspaceBillingQueryDocument);
