import { EventDateFieldsFragment } from "@/graphql/fragments/event-date";
import { graphql } from "@/lib/graphql";

/** Creates an event date; consumed by Settings → General (0025) and the create flow (0026). */
export const CreateEventDateMutation = graphql(
  `
    mutation CreateEventDate($eventId: ID!, $input: CreateEventDateInput!) {
      createEventDate(eventId: $eventId, input: $input) {
        ...EventDateFields
      }
    }
  `,
  [EventDateFieldsFragment],
);
