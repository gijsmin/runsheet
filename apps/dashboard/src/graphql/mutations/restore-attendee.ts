import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

const RestoreAttendeeMutationDocument = graphql(
  `
    mutation RestoreAttendee($attendeeId: ID!) {
      restoreAttendee(attendeeId: $attendeeId) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const RestoreAttendeeMutation = graphql.persisted<
  typeof RestoreAttendeeMutationDocument
>("RestoreAttendee", RestoreAttendeeMutationDocument);
