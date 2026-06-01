import { graphql } from "@/lib/graphql";

export const ChangePasswordMutation = graphql(
  `mutation ChangePassword($input: ChangePasswordInput!) {
    changePassword(input: $input) {
      success
    }
  }`,
);
