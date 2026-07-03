import { InvitationRowFragment } from "@/graphql/fragments/invitation-row";
import { graphql } from "@/lib/graphql";

const RoleAssignedInvitationsQueryDocument = graphql(
  `
    query RoleAssignedInvitations(
      $workspaceId: ID!
      $roleId: ID!
      $first: Int
      $after: String
    ) {
      role(workspaceId: $workspaceId, roleId: $roleId) {
        id
        assignedInvitations(first: $first, after: $after) {
          edges {
            cursor
            node {
              ...InvitationRow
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
  [InvitationRowFragment],
);

export const RoleAssignedInvitationsQuery = graphql.persisted<
  typeof RoleAssignedInvitationsQueryDocument
>("RoleAssignedInvitations", RoleAssignedInvitationsQueryDocument);
