import { UserFieldsFragment } from "@/graphql/fragments/user";
import { graphql } from "@/lib/graphql";

export const CancelEmailChangeMutation = graphql(
  `mutation CancelEmailChange {
    cancelEmailChange {
      user {
        ...UserFields
      }
    }
  }`,
  [UserFieldsFragment],
);
