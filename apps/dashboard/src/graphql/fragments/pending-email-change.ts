import { graphql } from "@/lib/graphql";

export const PendingEmailChangeFieldsFragment = graphql(`
  fragment PendingEmailChangeFields on EmailChangeRequest {
    id
    newEmail
    expiresAt
    createdAt
  }
`);
