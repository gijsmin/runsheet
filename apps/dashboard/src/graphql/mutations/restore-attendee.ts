import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

export const RestoreAttendeeMutation = graphql(
  `
    mutation RestoreAttendee($attendeeId: ID!) {
      restoreAttendee(attendeeId: $attendeeId) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);
