import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

const DeleteAttendeeRemarkMutationDocument = graphql(
  `
    mutation DeleteAttendeeRemark($remarkId: ID!) {
      deleteAttendeeRemark(remarkId: $remarkId) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const DeleteAttendeeRemarkMutation = graphql.persisted<
  typeof DeleteAttendeeRemarkMutationDocument
>("DeleteAttendeeRemark", DeleteAttendeeRemarkMutationDocument);
