import { UserFieldsFragment } from "@/graphql/fragments/user";
import { graphql } from "@/lib/graphql";

export const MemberRowFragment = graphql(
  `
    fragment MemberRow on WorkspaceMember {
      id
      status
      title
      joinedAt
      removedAt
      createdAt
      updatedAt
      user {
        ...UserFields
      }
      role {
        id
        name
        description
        key
        scope
        isSystem
        permissions {
          key
        }
      }
      eventAccessSummary {
        allEvents
        specificEventCount
      }
    }
  `,
  [UserFieldsFragment],
);
