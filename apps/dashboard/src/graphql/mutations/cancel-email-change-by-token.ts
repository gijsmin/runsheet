import { graphql } from "@/lib/graphql";

export const CancelEmailChangeByTokenMutation = graphql(
  `mutation CancelEmailChangeByToken($token: String!) {
    cancelEmailChangeByToken(token: $token) {
      success
    }
  }`,
);
