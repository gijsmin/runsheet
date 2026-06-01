import { FileFieldsFragment } from "@/graphql/fragments/file";
import { graphql } from "@/lib/graphql";

export const DeactivateWorkspaceMutation = graphql(
  `
    mutation DeactivateWorkspace(
      $workspaceId: ID!
      $input: DeactivateWorkspaceInput
    ) {
      deactivateWorkspace(workspaceId: $workspaceId, input: $input) {
        workspace {
          id
          name
          slug
          deactivatedAt
          deactivatedBy {
            id
            firstName
            lastName
            email
          }
          logo {
            ...FileFields
          }
        }
      }
    }
  `,
  [FileFieldsFragment],
);
