import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

export const ChangeAttendeeGuestlistMutation = graphql(
  `
    mutation ChangeAttendeeGuestlist($attendeeId: ID!, $guestlistId: ID!) {
      changeAttendeeGuestlist(attendeeId: $attendeeId, guestlistId: $guestlistId) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);
