import { graphql } from "@/lib/graphql";

export const RevokeSessionMutation = graphql(
  `mutation RevokeSession($sessionId: ID!) {
    revokeSession(sessionId: $sessionId) {
      success
    }
  }`,
);
