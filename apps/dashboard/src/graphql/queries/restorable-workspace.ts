import { RestorableWorkspaceFieldsFragment } from "@/graphql/fragments/restorable-workspace";
import { graphql } from "@/lib/graphql";

const RestorableWorkspaceQueryDocument = graphql(
  `
    query RestorableWorkspace($workspaceId: ID!) {
      restorableWorkspace(workspaceId: $workspaceId) {
        ...RestorableWorkspaceFields
      }
    }
  `,
  [RestorableWorkspaceFieldsFragment],
);

export const RestorableWorkspaceQuery = graphql.persisted<
  typeof RestorableWorkspaceQueryDocument
>("RestorableWorkspace", RestorableWorkspaceQueryDocument);
