import { graphql } from "@/lib/graphql";

/** Event-scoped options for adding/changing explicit event memberships. */
const EventMembershipOptionsQueryDocument = graphql(`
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

export const EventMembershipOptionsQuery = graphql.persisted<
  typeof EventMembershipOptionsQueryDocument
>("EventMembershipOptions", EventMembershipOptionsQueryDocument);
