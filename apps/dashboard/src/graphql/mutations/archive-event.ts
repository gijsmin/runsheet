import { graphql } from "@/lib/graphql";

const ArchiveEventMutationDocument = graphql(`
  mutation ArchiveEvent($eventId: ID!) {
    archiveEvent(eventId: $eventId) {
      id
      slug
      status
      name
    }
  }
`);

export const ArchiveEventMutation = graphql.persisted<
  typeof ArchiveEventMutationDocument
>("ArchiveEvent", ArchiveEventMutationDocument);
