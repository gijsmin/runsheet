import { WorkspaceSettingsFragment } from "@/graphql/fragments/workspace-settings";
import { graphql } from "@/lib/graphql";

const SetWorkspaceLogoMutationDocument = graphql(
  `
    mutation SetWorkspaceLogo($workspaceId: ID!, $fileId: ID) {
      setWorkspaceLogo(workspaceId: $workspaceId, fileId: $fileId) {
        ...WorkspaceSettings
      }
    }
  `,
  [WorkspaceSettingsFragment],
);

export const SetWorkspaceLogoMutation = graphql.persisted<
  typeof SetWorkspaceLogoMutationDocument
>("SetWorkspaceLogo", SetWorkspaceLogoMutationDocument);
