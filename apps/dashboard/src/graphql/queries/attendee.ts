import { AssignedItemFragment } from "@/graphql/fragments/assigned-item";
import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { AttendeeNoteFragment } from "@/graphql/fragments/attendee-note";
import { RelatedAttendeeFragment } from "@/graphql/fragments/related-attendee";
import { graphql } from "@/lib/graphql";

/** Loads a single attendee's full detail for the drawer by canonical UUID. */
export const AttendeeQuery = graphql(
  `
    query Attendee(
      $id: ID!
      $includeNotes: Boolean! = false
      $includeRelatedAttendees: Boolean! = false
      $includeAssignedItems: Boolean! = false
    ) {
      attendee(id: $id) {
        ...AttendeeDetail
        notes @include(if: $includeNotes) {
          ...AttendeeNote
        }
        relatedAttendees @include(if: $includeRelatedAttendees) {
          ...RelatedAttendee
        }
        assignedItems @include(if: $includeAssignedItems) {
          ...AssignedItem
        }
      }
    }
  `,
  [
    AttendeeDetailFragment,
    AttendeeNoteFragment,
    RelatedAttendeeFragment,
    AssignedItemFragment,
  ],
);
