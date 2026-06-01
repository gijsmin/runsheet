import { graphql } from "@/lib/graphql";

export const RequestPasswordResetMutation = graphql(
  `mutation RequestPasswordReset($input: RequestPasswordResetInput!) {
    requestPasswordReset(input: $input) {
      success
    }
  }`,
);
