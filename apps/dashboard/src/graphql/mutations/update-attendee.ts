import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

export const UpdateAttendeeMutation = graphql(
  `
    mutation UpdateAttendee($attendeeId: ID!, $input: UpdateAttendeeInput!) {
      updateAttendee(attendeeId: $attendeeId, input: $input) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);
