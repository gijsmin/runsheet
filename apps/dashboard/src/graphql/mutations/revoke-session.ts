import { graphql } from "@/lib/graphql";

const RevokeSessionMutationDocument = graphql(
  `mutation RevokeSession($sessionId: ID!) {
    revokeSession(sessionId: $sessionId) {
      success
    }
  }`,
);

export const RevokeSessionMutation = graphql.persisted<
  typeof RevokeSessionMutationDocument
>("RevokeSession", RevokeSessionMutationDocument);
