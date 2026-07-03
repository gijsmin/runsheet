import { FileFieldsFragment } from "@/graphql/fragments/file";
import { graphql } from "@/lib/graphql";

const SetEventImageMutationDocument = graphql(
  `
    mutation SetEventImage($eventId: ID!, $fileId: ID) {
      setEventImage(eventId: $eventId, fileId: $fileId) {
        id
        image {
          ...FileFields
        }
      }
    }
  `,
  [FileFieldsFragment],
);

export const SetEventImageMutation = graphql.persisted<
  typeof SetEventImageMutationDocument
>("SetEventImage", SetEventImageMutationDocument);
