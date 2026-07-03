import { EventMembershipRowFragment } from "@/graphql/fragments/event-membership-row";
import { graphql } from "@/lib/graphql";

const RoleAssignedEventMembershipsQueryDocument = graphql(
  `
    query RoleAssignedEventMemberships(
      $workspaceId: ID!
      $roleId: ID!
      $first: Int
      $after: String
    ) {
      role(workspaceId: $workspaceId, roleId: $roleId) {
        id
        assignedEventMemberships(first: $first, after: $after) {
          edges {
            cursor
            node {
              ...EventMembershipRow
              workspaceMember {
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
            }
          }
          pageInfo {
            hasNextPage
            endCursor
          }
          totalCount
        }
      }
    }
  `,
  [EventMembershipRowFragment],
);

export const RoleAssignedEventMembershipsQuery = graphql.persisted<
  typeof RoleAssignedEventMembershipsQueryDocument
>("RoleAssignedEventMemberships", RoleAssignedEventMembershipsQueryDocument);
