import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

const CreateAttendeeRemarkMutationDocument = graphql(
  `
    mutation CreateAttendeeRemark($attendeeId: ID!, $input: CreateAttendeeRemarkInput!) {
      createAttendeeRemark(attendeeId: $attendeeId, input: $input) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const CreateAttendeeRemarkMutation = graphql.persisted<
  typeof CreateAttendeeRemarkMutationDocument
>("CreateAttendeeRemark", CreateAttendeeRemarkMutationDocument);
