import { AttendeeCustomFieldValueFragment } from "@/graphql/fragments/attendee-custom-field-value";
import { AttendeeListItemFragment } from "@/graphql/fragments/attendee-list-item";
import { EventDateFieldsFragment } from "@/graphql/fragments/event-date";
import { graphql } from "@/lib/graphql";

/**
 * Full attendee detail for the dedicated detail page. Composes the list-item
 * identity fields so a normalized cache update from any `Attendee!` mutation
 * also refreshes the matching list row. Sub-record collections are loaded by
 * `AttendeeQuery`; the History tab is loaded separately via
 * `AttendeeActivityQuery`.
 */
export const AttendeeDetailFragment = graphql(
  `
    fragment AttendeeDetail on Attendee {
      ...AttendeeListItem
      briefingUrl
      source
      createdAt
      updatedAt
      lifecycleStage
      activeCheckIn {
        id
        checkedInAt
        checkedInBy {
          id
          firstName
          lastName
        }
        eventDate {
          ...EventDateFields
        }
      }
      checkIns {
        id
        checkedInAt
        eventDate {
          ...EventDateFields
        }
      }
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
      eventDates {
        ...EventDateFields
      }
      customFieldValues {
        ...AttendeeCustomFieldValue
      }
    }
  `,
  [
    AttendeeListItemFragment,
    AttendeeCustomFieldValueFragment,
    EventDateFieldsFragment,
  ],
);
