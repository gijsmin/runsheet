import { FileFieldsFragment } from "@/graphql/fragments/file";
import { graphql } from "@/lib/graphql";

export const SetEventImageMutation = graphql(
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
