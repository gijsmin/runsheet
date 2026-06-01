import { graphql } from "@/lib/graphql";

/**
 * Attendee identity fields shared by list rows, related-attendee rows, and the
 * detail fragment. List-only assigned-item chips are selected by the list query
 * itself so permission-gated detail includes remain authoritative.
 */
export const AttendeeListItemFragment = graphql(`
  fragment AttendeeListItem on Attendee {
    id
    displayId
    displayNumber
    name
    email
    status
    createdAt
    guestlist {
      id
      name
      color
      codePrefix
    }
  }
`);
