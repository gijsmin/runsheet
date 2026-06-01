import { UserFieldsFragment } from "@/graphql/fragments/user";
import { graphql } from "@/lib/graphql";

export const VerifyEmailMutation = graphql(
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
