import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

const ApproveAttendeeMutationDocument = graphql(
  `
    mutation ApproveAttendee($attendeeId: ID!, $includeItems: Boolean) {
      approveAttendee(attendeeId: $attendeeId, includeItems: $includeItems) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const ApproveAttendeeMutation = graphql.persisted<
  typeof ApproveAttendeeMutationDocument
>("ApproveAttendee", ApproveAttendeeMutationDocument);
