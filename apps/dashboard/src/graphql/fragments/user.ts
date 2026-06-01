import { FileFieldsFragment } from "@/graphql/fragments/file";
import { PendingEmailChangeFieldsFragment } from "@/graphql/fragments/pending-email-change";
import { graphql } from "@/lib/graphql";

export const UserFieldsFragment = graphql(
  `
    fragment UserFields on User {
      id
      email
      firstName
      lastName
      language
      timezone
      emailVerifiedAt
      googleIdentity {
        id
        email
        linkedAt
      }
      avatar {
        ...FileFields
      }
      pendingEmailChange {
        ...PendingEmailChangeFields
      }
    }
  `,
  [FileFieldsFragment, PendingEmailChangeFieldsFragment],
);
