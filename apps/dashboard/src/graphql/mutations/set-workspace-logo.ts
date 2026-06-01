import { WorkspaceSettingsFragment } from "@/graphql/fragments/workspace-settings";
import { graphql } from "@/lib/graphql";

export const SetWorkspaceLogoMutation = graphql(
  `
    mutation SetWorkspaceLogo($workspaceId: ID!, $fileId: ID) {
      setWorkspaceLogo(workspaceId: $workspaceId, fileId: $fileId) {
        ...WorkspaceSettings
      }
    }
  `,
  [WorkspaceSettingsFragment],
);
