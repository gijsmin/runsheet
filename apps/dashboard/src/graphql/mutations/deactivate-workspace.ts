import { RestorableWorkspaceFieldsFragment } from "@/graphql/fragments/restorable-workspace";
import { graphql } from "@/lib/graphql";

const DeactivateWorkspaceMutationDocument = graphql(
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

export const DeactivateWorkspaceMutation = graphql.persisted<
  typeof DeactivateWorkspaceMutationDocument
>("DeactivateWorkspace", DeactivateWorkspaceMutationDocument);
