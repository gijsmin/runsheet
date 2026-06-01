import { EventDateFieldsFragment } from "@/graphql/fragments/event-date";
import { FileFieldsFragment } from "@/graphql/fragments/file";
import { graphql } from "@/lib/graphql";

/** Updates an existing event's identity fields; owned by Settings → General (0025). */
export const UpdateEventMutation = graphql(
  `
    mutation UpdateEvent($eventId: ID!, $input: UpdateEventInput!) {
      updateEvent(eventId: $eventId, input: $input) {
        id
        slug
        name
        status
        scheduleState
        timezone
        description
        location
        permissions
        dates {
          ...EventDateFields
        }
        image {
          ...FileFields
        }
      }
    }
  `,
  [EventDateFieldsFragment, FileFieldsFragment],
);
