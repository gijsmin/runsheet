import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

export const DeleteAttendeeMutation = graphql(
  `
    mutation DeleteAttendee($attendeeId: ID!) {
      deleteAttendee(attendeeId: $attendeeId) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);
