import { EventDateFieldsFragment } from "@/graphql/fragments/event-date";
import { FileFieldsFragment } from "@/graphql/fragments/file";
import { graphql } from "@/lib/graphql";

const UpdateEventMutationDocument = graphql(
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

export const UpdateEventMutation = graphql.persisted<
  typeof UpdateEventMutationDocument
>("UpdateEvent", UpdateEventMutationDocument);
