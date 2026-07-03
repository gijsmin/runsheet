import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

const AddRelatedAttendeeMutationDocument = graphql(
  `
    mutation AddRelatedAttendee(
      $attendeeId: ID!
      $input: AddRelatedAttendeeInput!
    ) {
      addRelatedAttendee(attendeeId: $attendeeId, input: $input) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const AddRelatedAttendeeMutation = graphql.persisted<
  typeof AddRelatedAttendeeMutationDocument
>("AddRelatedAttendee", AddRelatedAttendeeMutationDocument);
