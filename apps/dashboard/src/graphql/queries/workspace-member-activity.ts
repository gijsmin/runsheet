import { ActivityConnectionFieldsFragment } from "@/graphql/fragments/activity-connection";
import { graphql } from "@/lib/graphql";

const WorkspaceMemberActivityQueryDocument = graphql(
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
          ...ActivityConnectionFields
        }
      }
    }
  `,
  [ActivityConnectionFieldsFragment],
);

export const WorkspaceMemberActivityQuery = graphql.persisted<
  typeof WorkspaceMemberActivityQueryDocument
>("WorkspaceMemberActivity", WorkspaceMemberActivityQueryDocument);
