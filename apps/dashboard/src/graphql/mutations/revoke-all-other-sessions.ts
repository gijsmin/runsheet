import { graphql } from "@/lib/graphql";

export const RevokeAllOtherSessionsMutation = graphql(
  `mutation RevokeAllOtherSessions {
    revokeAllOtherSessions {
      revokedCount
    }
  }`,
);
