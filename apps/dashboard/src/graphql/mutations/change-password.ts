import { graphql } from "@/lib/graphql";

const ChangePasswordMutationDocument = graphql(
  `mutation ChangePassword($input: ChangePasswordInput!) {
    changePassword(input: $input) {
      success
    }
  }`,
);

export const ChangePasswordMutation = graphql.persisted<
  typeof ChangePasswordMutationDocument
>("ChangePassword", ChangePasswordMutationDocument);
