import { InvoiceFragment } from "@/graphql/fragments/invoice";
import { graphql } from "@/lib/graphql";

const WorkspaceBillingInvoicesQueryDocument = graphql(
  `
    query WorkspaceBillingInvoices(
      $workspaceId: ID!
      $first: Int
      $after: String
    ) {
      workspaceBillingInvoices(
        workspaceId: $workspaceId
        first: $first
        after: $after
      ) {
        edges {
          cursor
          node {
            ...InvoiceFields
          }
        }
        pageInfo {
          endCursor
          hasNextPage
        }
      }
    }
  `,
  [InvoiceFragment],
);

export const WorkspaceBillingInvoicesQuery = graphql.persisted<
  typeof WorkspaceBillingInvoicesQueryDocument
>("WorkspaceBillingInvoices", WorkspaceBillingInvoicesQueryDocument);
