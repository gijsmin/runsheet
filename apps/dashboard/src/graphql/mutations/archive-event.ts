import { graphql } from "@/lib/graphql";

export const ArchiveEventMutation = graphql(`
  mutation ArchiveEvent($eventId: ID!) {
    archiveEvent(eventId: $eventId) {
      id
      slug
      status
      name
    }
  }
`);
