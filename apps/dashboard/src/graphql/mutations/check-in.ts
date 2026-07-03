import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

/**
 * The optional `eventDateId` records the active operational date; the backend
 * accepts any same-event date, even one the attendee does not attend — this
 * backs the "Check in anyway" affordance for off-date attendees.
 */
const CheckInAttendeeMutationDocument = graphql(
  `
    mutation CheckInAttendee($attendeeId: ID!, $input: CheckInAttendeeInput!) {
      checkInAttendee(attendeeId: $attendeeId, input: $input) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const CheckInAttendeeMutation = graphql.persisted<
  typeof CheckInAttendeeMutationDocument
>("CheckInAttendee", CheckInAttendeeMutationDocument);

const UndoAttendeeCheckInMutationDocument = graphql(
  `
    mutation UndoAttendeeCheckIn($attendeeId: ID!, $eventDateId: ID) {
      undoAttendeeCheckIn(attendeeId: $attendeeId, eventDateId: $eventDateId) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const UndoAttendeeCheckInMutation = graphql.persisted<
  typeof UndoAttendeeCheckInMutationDocument
>("UndoAttendeeCheckIn", UndoAttendeeCheckInMutationDocument);
