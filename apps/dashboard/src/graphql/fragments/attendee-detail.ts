import { AttendeeCustomFieldValueFragment } from "@/graphql/fragments/attendee-custom-field-value";
import { AttendeeListItemFragment } from "@/graphql/fragments/attendee-list-item";
import { graphql } from "@/lib/graphql";

/**
 * Full attendee detail for the drawer (Overview/Items/Notes tabs). Composes the
 * list-item identity fields so a normalized cache update from any `Attendee!`
 * mutation also refreshes the matching list row. Sub-record collections back the
 * permission-gated drawer tab records are loaded by `AttendeeQuery`, while the
 * Activity tab is loaded separately via `AttendeeActivityQuery`.
 */
export const AttendeeDetailFragment = graphql(
  `
    fragment AttendeeDetail on Attendee {
      ...AttendeeListItem
      email
      source
      createdAt
      updatedAt
      event {
        id
      }
      guestlist {
        id
        name
        slug
        color
        codePrefix
        status
      }
      customFieldValues {
        ...AttendeeCustomFieldValue
      }
    }
  `,
  [AttendeeListItemFragment, AttendeeCustomFieldValueFragment],
);
