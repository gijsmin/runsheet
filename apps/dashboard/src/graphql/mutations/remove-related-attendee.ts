import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

const RemoveRelatedAttendeeMutationDocument = graphql(
  `
    mutation RemoveRelatedAttendee($attendeeId: ID!, $relatedAttendeeId: ID!) {
      removeRelatedAttendee(
        attendeeId: $attendeeId
        relatedAttendeeId: $relatedAttendeeId
      ) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const RemoveRelatedAttendeeMutation = graphql.persisted<
  typeof RemoveRelatedAttendeeMutationDocument
>("RemoveRelatedAttendee", RemoveRelatedAttendeeMutationDocument);
