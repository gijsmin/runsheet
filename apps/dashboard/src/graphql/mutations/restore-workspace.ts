import { RestorableWorkspaceFieldsFragment } from "@/graphql/fragments/restorable-workspace";
import { graphql } from "@/lib/graphql";

const RestoreWorkspaceMutationDocument = graphql(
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

export const RestoreWorkspaceMutation = graphql.persisted<
  typeof RestoreWorkspaceMutationDocument
>("RestoreWorkspace", RestoreWorkspaceMutationDocument);
