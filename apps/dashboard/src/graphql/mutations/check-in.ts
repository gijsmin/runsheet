import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

/**
 * The optional `eventDateId` records the active operational date; the backend
 * accepts any same-event date, even one the attendee does not attend — this
 * backs the "Check in anyway" affordance for off-date attendees.
 */
export const CheckInAttendeeMutation = graphql(
  `
    mutation CheckInAttendee($attendeeId: ID!, $input: CheckInAttendeeInput!) {
      checkInAttendee(attendeeId: $attendeeId, input: $input) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const UndoAttendeeCheckInMutation = graphql(
  `
    mutation UndoAttendeeCheckIn($attendeeId: ID!, $eventDateId: ID) {
      undoAttendeeCheckIn(attendeeId: $attendeeId, eventDateId: $eventDateId) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);
