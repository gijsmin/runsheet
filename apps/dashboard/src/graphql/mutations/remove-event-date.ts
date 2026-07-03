import { graphql } from "@/lib/graphql";

const RemoveEventDateMutationDocument = graphql(`
  mutation RemoveEventDate($eventDateId: ID!) {
    removeEventDate(eventDateId: $eventDateId)
  }
`);

export const RemoveEventDateMutation = graphql.persisted<
  typeof RemoveEventDateMutationDocument
>("RemoveEventDate", RemoveEventDateMutationDocument);
