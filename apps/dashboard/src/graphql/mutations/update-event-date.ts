import { EventDateFieldsFragment } from "@/graphql/fragments/event-date";
import { graphql } from "@/lib/graphql";

const UpdateEventDateMutationDocument = graphql(
  `
    mutation UpdateEventDate($eventDateId: ID!, $input: UpdateEventDateInput!) {
      updateEventDate(eventDateId: $eventDateId, input: $input) {
        ...EventDateFields
      }
    }
  `,
  [EventDateFieldsFragment],
);

export const UpdateEventDateMutation = graphql.persisted<
  typeof UpdateEventDateMutationDocument
>("UpdateEventDate", UpdateEventDateMutationDocument);
