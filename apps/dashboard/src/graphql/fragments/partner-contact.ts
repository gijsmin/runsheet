import { graphql } from "@/lib/graphql";

/** Scalar fields for a partner contact row (drawer list + primary/derived count). */
export const PartnerContactFieldsFragment = graphql(`
  fragment PartnerContactFields on PartnerContact {
    id
    firstName
    lastName
    email
    phone
    role
    notes
    isPrimary
    status
    createdAt
    updatedAt
  }
`);
