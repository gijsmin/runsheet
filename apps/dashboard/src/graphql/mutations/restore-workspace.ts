import { FileFieldsFragment } from "@/graphql/fragments/file";
import { graphql } from "@/lib/graphql";

export const RestoreWorkspaceMutation = graphql(
  `
    mutation RestoreWorkspace($workspaceId: ID!) {
      restoreWorkspace(workspaceId: $workspaceId) {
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
