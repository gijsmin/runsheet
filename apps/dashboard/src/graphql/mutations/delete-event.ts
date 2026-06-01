import { graphql } from "@/lib/graphql";

export const DeleteEventMutation = graphql(`
  mutation DeleteEvent($eventId: ID!) {
    deleteEvent(eventId: $eventId) {
      id
      slug
      status
      name
    }
  }
`);
