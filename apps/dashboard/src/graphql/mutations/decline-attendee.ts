import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

export const DeclineAttendeeMutation = graphql(
  `
    mutation DeclineAttendee($attendeeId: ID!) {
      declineAttendee(attendeeId: $attendeeId) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);
