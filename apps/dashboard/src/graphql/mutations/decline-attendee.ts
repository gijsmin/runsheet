import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

const DeclineAttendeeMutationDocument = graphql(
  `
    mutation DeclineAttendee(
      $attendeeId: ID!
      $includeItems: Boolean
      $reviewNote: String
    ) {
      declineAttendee(
        attendeeId: $attendeeId
        includeItems: $includeItems
        reviewNote: $reviewNote
      ) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const DeclineAttendeeMutation = graphql.persisted<
  typeof DeclineAttendeeMutationDocument
>("DeclineAttendee", DeclineAttendeeMutationDocument);
