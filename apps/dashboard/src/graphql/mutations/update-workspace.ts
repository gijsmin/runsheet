import { WorkspaceSettingsFragment } from "@/graphql/fragments/workspace-settings";
import { graphql } from "@/lib/graphql";

const UpdateWorkspaceMutationDocument = graphql(
  `
    mutation UpdateWorkspace($workspaceId: ID!, $input: UpdateWorkspaceInput!) {
      updateWorkspace(workspaceId: $workspaceId, input: $input) {
        ...WorkspaceSettings
      }
    }
  `,
  [WorkspaceSettingsFragment],
);

export const UpdateWorkspaceMutation = graphql.persisted<
  typeof UpdateWorkspaceMutationDocument
>("UpdateWorkspace", UpdateWorkspaceMutationDocument);
