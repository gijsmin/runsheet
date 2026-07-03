import { UserFieldsFragment } from "@/graphql/fragments/user";
import { graphql } from "@/lib/graphql";

const CancelEmailChangeMutationDocument = graphql(
  `mutation CancelEmailChange {
    cancelEmailChange {
      user {
        ...UserFields
      }
    }
  }`,
  [UserFieldsFragment],
);

export const CancelEmailChangeMutation = graphql.persisted<
  typeof CancelEmailChangeMutationDocument
>("CancelEmailChange", CancelEmailChangeMutationDocument);
