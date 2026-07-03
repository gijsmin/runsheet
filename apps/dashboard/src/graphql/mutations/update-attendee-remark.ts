import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

const UpdateAttendeeRemarkMutationDocument = graphql(
  `
    mutation UpdateAttendeeRemark($remarkId: ID!, $input: UpdateAttendeeRemarkInput!) {
      updateAttendeeRemark(remarkId: $remarkId, input: $input) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const UpdateAttendeeRemarkMutation = graphql.persisted<
  typeof UpdateAttendeeRemarkMutationDocument
>("UpdateAttendeeRemark", UpdateAttendeeRemarkMutationDocument);
