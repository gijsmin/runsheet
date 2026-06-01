import { graphql } from "@/lib/graphql";

export const RestoreEventMutation = graphql(`
  mutation RestoreEvent($eventId: ID!) {
    restoreEvent(eventId: $eventId) {
      id
      slug
      status
      name
    }
  }
`);
