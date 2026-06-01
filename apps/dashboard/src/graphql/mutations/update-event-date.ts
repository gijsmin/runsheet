import { EventDateFieldsFragment } from "@/graphql/fragments/event-date";
import { graphql } from "@/lib/graphql";

/** Updates an event date; owned by Settings → General (0025). */
export const UpdateEventDateMutation = graphql(
  `
    mutation UpdateEventDate($eventDateId: ID!, $input: UpdateEventDateInput!) {
      updateEventDate(eventDateId: $eventDateId, input: $input) {
        ...EventDateFields
      }
    }
  `,
  [EventDateFieldsFragment],
);
