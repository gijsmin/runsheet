import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

const DeleteAttendeeMutationDocument = graphql(
  `
    mutation DeleteAttendee($attendeeId: ID!) {
      deleteAttendee(attendeeId: $attendeeId) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const DeleteAttendeeMutation = graphql.persisted<
  typeof DeleteAttendeeMutationDocument
>("DeleteAttendee", DeleteAttendeeMutationDocument);
