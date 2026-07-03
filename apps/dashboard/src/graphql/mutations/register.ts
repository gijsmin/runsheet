import { graphql } from "@/lib/graphql";

const RegisterMutationDocument = graphql(
  `mutation Register($input: RegisterInput!) {
    register(input: $input) {
      success
    }
  }`,
);

export const RegisterMutation = graphql.persisted<
  typeof RegisterMutationDocument
>("Register", RegisterMutationDocument);
