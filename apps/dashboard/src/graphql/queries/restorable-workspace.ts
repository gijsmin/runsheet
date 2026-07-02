import { RestorableWorkspaceFieldsFragment } from "@/graphql/fragments/restorable-workspace";
import { graphql } from "@/lib/graphql";

export const RestorableWorkspaceQuery = graphql(
  `
    query RestorableWorkspace($workspaceId: ID!) {
      restorableWorkspace(workspaceId: $workspaceId) {
        ...RestorableWorkspaceFields
      }
    }
  `,
  [RestorableWorkspaceFieldsFragment],
);
