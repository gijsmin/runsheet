import type { EventStatus as GraphQLEventStatus } from "@generated/resolvers";
import type { EventStatus } from "@runsheet/database";
import { toGqlEnum } from "@/core/graphql/enum-case";

/** Maps a lowercase DB event status to the uppercase GraphQL enum. */
export const toGqlEventStatus = (status: EventStatus): GraphQLEventStatus =>
  toGqlEnum(status);
