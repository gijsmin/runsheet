import { AttendeeListItemFragment } from "@/graphql/fragments/attendee-list-item";
import { graphql } from "@/lib/graphql";

/**
 * Lightweight check-in roster row: identity + guestlist (via AttendeeListItem),
 * the attendee's attending dates, and their active check-ins (one per checked-in
 * date — the row derives per-active-date check-in state from these). Per-row
 * remark and item-progress counts ride on the connection edge — the row
 * deliberately carries no full assigned-item rows so the roster stays light at
 * event scale; full items load with the selected attendee's detail query.
 */
export const CheckInRosterRowFragment = graphql(
  `
    fragment CheckInRosterRow on Attendee {
      ...AttendeeListItem
      eventDates {
        id
      }
      checkIns {
        id
        checkedInAt
        eventDate {
          id
        }
      }
    }
  `,
  [AttendeeListItemFragment],
);
