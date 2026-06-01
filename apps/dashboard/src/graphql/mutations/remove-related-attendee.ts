import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

export const RemoveRelatedAttendeeMutation = graphql(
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
