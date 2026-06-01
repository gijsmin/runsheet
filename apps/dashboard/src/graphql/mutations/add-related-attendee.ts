import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

export const AddRelatedAttendeeMutation = graphql(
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
