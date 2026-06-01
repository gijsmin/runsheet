import { graphql } from "@/lib/graphql";

export const RegisterMutation = graphql(
  `mutation Register($input: RegisterInput!) {
    register(input: $input) {
      success
    }
  }`,
);
