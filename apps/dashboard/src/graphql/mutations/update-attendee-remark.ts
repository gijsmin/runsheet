import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

export const UpdateAttendeeRemarkMutation = graphql(
  `
    mutation UpdateAttendeeRemark($remarkId: ID!, $input: UpdateAttendeeRemarkInput!) {
      updateAttendeeRemark(remarkId: $remarkId, input: $input) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);
