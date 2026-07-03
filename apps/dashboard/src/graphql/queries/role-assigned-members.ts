import { MemberRowFragment } from "@/graphql/fragments/member-row";
import { graphql } from "@/lib/graphql";

const RoleAssignedMembersQueryDocument = graphql(
  `
    query RoleAssignedMembers(
      $workspaceId: ID!
      $roleId: ID!
      $first: Int
      $after: String
    ) {
      role(workspaceId: $workspaceId, roleId: $roleId) {
        id
        assignedMembers(first: $first, after: $after) {
          edges {
            cursor
            node {
              ...MemberRow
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
  [MemberRowFragment],
);

export const RoleAssignedMembersQuery = graphql.persisted<
  typeof RoleAssignedMembersQueryDocument
>("RoleAssignedMembers", RoleAssignedMembersQueryDocument);
