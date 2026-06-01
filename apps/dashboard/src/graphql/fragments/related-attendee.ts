import { AttendeeListItemFragment } from "@/graphql/fragments/attendee-list-item";
import { graphql } from "@/lib/graphql";

/**
 * A same-event related attendee link for the Overview tab. The linked attendee
 * reuses the list-item identity fields so the relation can render a row, plus the
 * guestlist `slug` so the row links to that attendee's clean URL.
 */
export const RelatedAttendeeFragment = graphql(
  `
    fragment RelatedAttendee on RelatedAttendee {
      id
      relationType
      attendee {
        ...AttendeeListItem
        guestlist {
          slug
        }
      }
    }
  `,
  [AttendeeListItemFragment],
);
