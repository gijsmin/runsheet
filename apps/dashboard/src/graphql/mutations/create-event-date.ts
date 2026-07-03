import { EventDateFieldsFragment } from "@/graphql/fragments/event-date";
import { graphql } from "@/lib/graphql";

const CreateEventDateMutationDocument = graphql(
  `
    mutation CreateEventDate($eventId: ID!, $input: CreateEventDateInput!) {
      createEventDate(eventId: $eventId, input: $input) {
        ...EventDateFields
      }
    }
  `,
  [EventDateFieldsFragment],
);

export const CreateEventDateMutation = graphql.persisted<
  typeof CreateEventDateMutationDocument
>("CreateEventDate", CreateEventDateMutationDocument);
