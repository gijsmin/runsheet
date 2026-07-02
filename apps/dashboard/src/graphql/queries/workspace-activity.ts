import { ActivityConnectionFieldsFragment } from "@/graphql/fragments/activity-connection";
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
        ...ActivityConnectionFields
      }
    }
  `,
  [ActivityConnectionFieldsFragment],
);
