import { graphql } from "@/lib/graphql";

/** Event-scoped options for adding/changing explicit event memberships. */
export const EventMembershipOptionsQuery = graphql(`
  query EventMembershipOptions($eventId: ID!) {
    eventMemberOptions(eventId: $eventId) {
      id
      user {
        id
        email
        firstName
        lastName
        avatar {
          id
          url
        }
      }
    }
    eventRoleOptions(eventId: $eventId) {
      id
      name
      description
      key
      isSystem
    }
  }
`);
