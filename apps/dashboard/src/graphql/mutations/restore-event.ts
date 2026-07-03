import { graphql } from "@/lib/graphql";

const RestoreEventMutationDocument = graphql(`
  mutation RestoreEvent($eventId: ID!) {
    restoreEvent(eventId: $eventId) {
      id
      slug
      status
      name
    }
  }
`);

export const RestoreEventMutation = graphql.persisted<
  typeof RestoreEventMutationDocument
>("RestoreEvent", RestoreEventMutationDocument);
