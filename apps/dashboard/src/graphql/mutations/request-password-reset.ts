import { graphql } from "@/lib/graphql";

const RequestPasswordResetMutationDocument = graphql(
  `mutation RequestPasswordReset($input: RequestPasswordResetInput!) {
    requestPasswordReset(input: $input) {
      success
    }
  }`,
);

export const RequestPasswordResetMutation = graphql.persisted<
  typeof RequestPasswordResetMutationDocument
>("RequestPasswordReset", RequestPasswordResetMutationDocument);
