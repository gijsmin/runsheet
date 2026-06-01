import { graphql } from "@/lib/graphql";

export const InvoiceFragment = graphql(`
  fragment InvoiceFields on Invoice {
    id
    amountDueCents
    currency
    status
    createdAt
    hostedInvoiceUrl
    invoicePdfUrl
  }
`);
