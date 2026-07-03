import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

const DeclineAttendeeMutationDocument = graphql(
  `
    mutation DeclineAttendee($attendeeId: ID!) {
      declineAttendee(attendeeId: $attendeeId) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const DeclineAttendeeMutation = graphql.persisted<
  typeof DeclineAttendeeMutationDocument
>("DeclineAttendee", DeclineAttendeeMutationDocument);
