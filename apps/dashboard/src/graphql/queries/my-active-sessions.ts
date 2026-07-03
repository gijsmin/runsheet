import { graphql } from "@/lib/graphql";

const MyActiveSessionsQueryDocument = graphql(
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

export const MyActiveSessionsQuery = graphql.persisted<
  typeof MyActiveSessionsQueryDocument
>("MyActiveSessions", MyActiveSessionsQueryDocument);
