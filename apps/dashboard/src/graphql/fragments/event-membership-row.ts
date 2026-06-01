import { EventDateFieldsFragment } from "@/graphql/fragments/event-date";
import { graphql } from "@/lib/graphql";

export const EventMembershipRowFragment = graphql(
  `
    fragment EventMembershipRow on EventMembership {
      id
      event {
        id
        name
        status
        scheduleState
        permissions
        dates {
          ...EventDateFields
        }
      }
      role {
        id
        name
        description
        key
        scope
        permissions {
          key
        }
      }
      createdAt
    }
  `,
  [EventDateFieldsFragment],
);
