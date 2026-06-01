import { graphql } from "@/lib/graphql";

export const MyActiveSessionsQuery = graphql(
  `query MyActiveSessions {
    myActiveSessions {
      id
      userAgent
      ipAddress
      city
      country
      isCurrent
      createdAt
      expiresAt
    }
  }`,
);
