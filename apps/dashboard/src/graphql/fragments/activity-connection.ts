import { WorkspaceActivityRowFragment } from "@/graphql/fragments/workspace-activity-row";
import { graphql } from "@/lib/graphql";

/** Shared cursor-connection selection for every activity feed. */
export const ActivityConnectionFieldsFragment = graphql(
  `
    fragment ActivityConnectionFields on ActivityConnection {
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
  `,
  [WorkspaceActivityRowFragment],
);
