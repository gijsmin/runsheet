import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

const ChangeAttendeeGuestlistMutationDocument = graphql(
  `
    mutation ChangeAttendeeGuestlist($attendeeId: ID!, $guestlistId: ID!) {
      changeAttendeeGuestlist(attendeeId: $attendeeId, guestlistId: $guestlistId) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const ChangeAttendeeGuestlistMutation = graphql.persisted<
  typeof ChangeAttendeeGuestlistMutationDocument
>("ChangeAttendeeGuestlist", ChangeAttendeeGuestlistMutationDocument);
