import { graphql } from "@/lib/graphql";

const CancelEmailChangeByTokenMutationDocument = graphql(
  `mutation CancelEmailChangeByToken($token: String!) {
    cancelEmailChangeByToken(token: $token) {
      success
    }
  }`,
);

export const CancelEmailChangeByTokenMutation = graphql.persisted<
  typeof CancelEmailChangeByTokenMutationDocument
>("CancelEmailChangeByToken", CancelEmailChangeByTokenMutationDocument);
