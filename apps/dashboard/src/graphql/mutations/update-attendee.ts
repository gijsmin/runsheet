import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

const UpdateAttendeeMutationDocument = graphql(
  `
    mutation UpdateAttendee($attendeeId: ID!, $input: UpdateAttendeeInput!) {
      updateAttendee(attendeeId: $attendeeId, input: $input) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const UpdateAttendeeMutation = graphql.persisted<
  typeof UpdateAttendeeMutationDocument
>("UpdateAttendee", UpdateAttendeeMutationDocument);
