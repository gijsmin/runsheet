import { graphql } from "@/lib/graphql";

const DeleteEventMutationDocument = graphql(`
  mutation DeleteEvent($eventId: ID!) {
    deleteEvent(eventId: $eventId) {
      id
      slug
      status
      name
    }
  }
`);

export const DeleteEventMutation = graphql.persisted<
  typeof DeleteEventMutationDocument
>("DeleteEvent", DeleteEventMutationDocument);
