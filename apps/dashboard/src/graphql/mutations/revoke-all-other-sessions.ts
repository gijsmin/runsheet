import { graphql } from "@/lib/graphql";

const RevokeAllOtherSessionsMutationDocument = graphql(
  `mutation RevokeAllOtherSessions {
    revokeAllOtherSessions {
      revokedCount
    }
  }`,
);

export const RevokeAllOtherSessionsMutation = graphql.persisted<
  typeof RevokeAllOtherSessionsMutationDocument
>("RevokeAllOtherSessions", RevokeAllOtherSessionsMutationDocument);
