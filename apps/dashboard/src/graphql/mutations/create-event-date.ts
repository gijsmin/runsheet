import { EventDateFieldsFragment } from "@/graphql/fragments/event-date";
import { graphql } from "@/lib/graphql";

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
