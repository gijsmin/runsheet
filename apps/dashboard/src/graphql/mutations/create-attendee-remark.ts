import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

export const CreateAttendeeRemarkMutation = graphql(
  `
    mutation CreateAttendeeRemark($attendeeId: ID!, $input: CreateAttendeeRemarkInput!) {
      createAttendeeRemark(attendeeId: $attendeeId, input: $input) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);
