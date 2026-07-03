import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

const CreateAttendeeMutationDocument = graphql(
  `
    mutation CreateAttendee($eventId: ID!, $input: CreateAttendeeInput!) {
      createAttendee(eventId: $eventId, input: $input) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const CreateAttendeeMutation = graphql.persisted<
  typeof CreateAttendeeMutationDocument
>("CreateAttendee", CreateAttendeeMutationDocument);
