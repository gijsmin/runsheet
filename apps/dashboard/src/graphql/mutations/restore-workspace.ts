import { RestorableWorkspaceFieldsFragment } from "@/graphql/fragments/restorable-workspace";
import { graphql } from "@/lib/graphql";

export const RestoreWorkspaceMutation = graphql(
  `
    mutation RestoreWorkspace($workspaceId: ID!) {
      restoreWorkspace(workspaceId: $workspaceId) {
        workspace {
          ...RestorableWorkspaceFields
        }
      }
    }
  `,
  [RestorableWorkspaceFieldsFragment],
);
