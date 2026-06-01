import { graphql } from "@/lib/graphql";

export const BillingPaymentMethodFragment = graphql(`
  fragment BillingPaymentMethodFields on BillingPaymentMethod {
    brand
    last4
    expMonth
    expYear
  }
`);
