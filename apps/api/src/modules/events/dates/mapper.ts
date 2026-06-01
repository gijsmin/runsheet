import type { EventDate as GraphQLEventDate } from "@generated/resolvers";
import type { EventDate } from "@runsheet/database";

/** Maps an event-date DB row to its GraphQL output shape (1:1 column passthrough). */
export const toGraphQLEventDate = (row: EventDate): GraphQLEventDate => ({
  id: row.id,
  startsAt: row.startsAt,
  endsAt: row.endsAt,
  name: row.name,
  isShowDay: row.isShowDay,
});
