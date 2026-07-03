import { graphql } from "@/lib/graphql";

const ResetPasswordMutationDocument = graphql(
  `mutation ResetPassword($input: ResetPasswordInput!) {
    resetPassword(input: $input) {
      success
    }
  }`,
);

export const ResetPasswordMutation = graphql.persisted<
  typeof ResetPasswordMutationDocument
>("ResetPassword", ResetPasswordMutationDocument);
