import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

export const ApproveAttendeeMutation = graphql(
  `
    mutation ApproveAttendee($attendeeId: ID!) {
      approveAttendee(attendeeId: $attendeeId) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);
