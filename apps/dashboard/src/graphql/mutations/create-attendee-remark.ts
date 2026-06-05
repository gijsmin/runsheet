import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

export const AddAttendeeRemarkMutation = graphql(
  `
    mutation AddAttendeeRemark($attendeeId: ID!, $input: CreateAttendeeRemarkInput!) {
      createAttendeeRemark(attendeeId: $attendeeId, input: $input) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);
