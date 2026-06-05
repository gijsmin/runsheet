import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

export const DeleteAttendeeRemarkMutation = graphql(
  `
    mutation DeleteAttendeeRemark($remarkId: ID!) {
      deleteAttendeeRemark(remarkId: $remarkId) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);
