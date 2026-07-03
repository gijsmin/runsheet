import { ActivityConnectionFieldsFragment } from "@/graphql/fragments/activity-connection";
import { graphql } from "@/lib/graphql";

const WorkspaceActivityQueryDocument = graphql(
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

export const WorkspaceActivityQuery = graphql.persisted<
  typeof WorkspaceActivityQueryDocument
>("WorkspaceActivity", WorkspaceActivityQueryDocument);
