import { RestorableWorkspaceFieldsFragment } from "@/graphql/fragments/restorable-workspace";
import { graphql } from "@/lib/graphql";

export const DeactivateWorkspaceMutation = graphql(
  `
    mutation DeactivateWorkspace(
      $workspaceId: ID!
      $input: DeactivateWorkspaceInput
    ) {
      deactivateWorkspace(workspaceId: $workspaceId, input: $input) {
        workspace {
          ...RestorableWorkspaceFields
        }
      }
    }
  `,
  [RestorableWorkspaceFieldsFragment],
);
