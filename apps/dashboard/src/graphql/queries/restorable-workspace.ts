import { FileFieldsFragment } from "@/graphql/fragments/file";
import { graphql } from "@/lib/graphql";

export const RestorableWorkspaceQuery = graphql(
  `
    query RestorableWorkspace($workspaceId: ID!) {
      restorableWorkspace(workspaceId: $workspaceId) {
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
  `,
  [FileFieldsFragment],
);
