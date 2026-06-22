import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

/**
 * Check-in mutations (0035). Both return the full `Attendee`, which normalizes by
 * id to refresh the detail pane. The check-in roster is a separate, non-cached
 * query, so its rows are kept current by the page's explicit refetch (not by
 * cache propagation). The optional `eventDateId` records the active operational
 * date; the backend accepts any same-event date (it does not require the attendee
 * to attend it — this backs the "Check in anyway" affordance for off-date attendees).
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
