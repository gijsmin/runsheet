import { FileFieldsFragment } from "@/graphql/fragments/file";
import { graphql } from "@/lib/graphql";

/** Sets or clears (fileId: null) an event's image; owned by Settings → General (0025). */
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
