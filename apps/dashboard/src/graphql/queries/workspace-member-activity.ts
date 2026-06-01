import { WorkspaceActivityRowFragment } from "@/graphql/fragments/workspace-activity-row";
import { graphql } from "@/lib/graphql";

export const WorkspaceMemberActivityQuery = graphql(
  `
    query WorkspaceMemberActivity(
      $workspaceId: ID!
      $workspaceMembershipId: ID!
      $first: Int
      $after: String
      $filter: WorkspaceMemberActivityFilterInput
    ) {
      workspaceMember(workspaceId: $workspaceId, memberId: $workspaceMembershipId) {
        id
        activity(first: $first, after: $after, filter: $filter) {
          totalCount
          pageInfo {
            hasNextPage
            endCursor
          }
          edges {
            cursor
            node {
              ...WorkspaceActivityRow
            }
          }
        }
      }
    }
  `,
  [WorkspaceActivityRowFragment],
);
