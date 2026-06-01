import { graphql } from "@/lib/graphql";

export const ResetPasswordMutation = graphql(
  `mutation ResetPassword($input: ResetPasswordInput!) {
    resetPassword(input: $input) {
      success
    }
  }`,
);
