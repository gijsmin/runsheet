import { UserFieldsFragment } from "@/graphql/fragments/user";
import { graphql } from "@/lib/graphql";

const VerifyEmailMutationDocument = graphql(
  `mutation VerifyEmail($token: String!) {
    verifyEmail(token: $token) {
      success
      user {
        ...UserFields
      }
    }
  }`,
  [UserFieldsFragment],
);

export const VerifyEmailMutation = graphql.persisted<
  typeof VerifyEmailMutationDocument
>("VerifyEmail", VerifyEmailMutationDocument);
