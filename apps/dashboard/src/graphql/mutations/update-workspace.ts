import { WorkspaceSettingsFragment } from "@/graphql/fragments/workspace-settings";
import { graphql } from "@/lib/graphql";

export const UpdateWorkspaceMutation = graphql(
  `
    mutation UpdateWorkspace($workspaceId: ID!, $input: UpdateWorkspaceInput!) {
      updateWorkspace(workspaceId: $workspaceId, input: $input) {
        ...WorkspaceSettings
      }
    }
  `,
  [WorkspaceSettingsFragment],
);
