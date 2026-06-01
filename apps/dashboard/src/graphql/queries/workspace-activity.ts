import { WorkspaceActivityRowFragment } from "@/graphql/fragments/workspace-activity-row";
import { graphql } from "@/lib/graphql";

export const WorkspaceActivityQuery = graphql(
  `
    query WorkspaceActivity(
      $workspaceId: ID!
      $filter: WorkspaceActivityFilterInput
      $first: Int
      $after: String
    ) {
      workspaceActivity(
        workspaceId: $workspaceId
        filter: $filter
        first: $first
        after: $after
      ) {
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
  `,
  [WorkspaceActivityRowFragment],
);
