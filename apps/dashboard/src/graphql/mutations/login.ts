import { graphql } from "@/lib/graphql";

const LoginMutationDocument = graphql(
  `mutation Login($input: LoginInput!) {
    login(input: $input) {
      success
    }
  }`,
);

export const LoginMutation = graphql.persisted<typeof LoginMutationDocument>(
  "Login",
  LoginMutationDocument,
);
