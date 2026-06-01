import type { EventStatus as GraphQLEventStatus } from "@generated/resolvers";
import type { EventStatus } from "@runsheet/database";

/** Maps a lowercase DB event status to the uppercase GraphQL enum. */
export const toGqlEventStatus = (status: EventStatus): GraphQLEventStatus => {
  switch (status) {
    case "draft":
      return "DRAFT";
    case "active":
      return "ACTIVE";
    case "archived":
      return "ARCHIVED";
  }
};
