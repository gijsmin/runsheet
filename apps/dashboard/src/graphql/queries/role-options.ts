import { graphql } from "@/lib/graphql";

const RoleOptionsQueryDocument = graphql(`
  query RoleOptions($workspaceId: ID!, $scope: RoleScope!) {
    roles(workspaceId: $workspaceId, scope: $scope) {
      id
      name
      description
      key
      scope
      isSystem
      isDeleted
      permissions {
        key
      }
    }
  }
`);

export const RoleOptionsQuery = graphql.persisted<
  typeof RoleOptionsQueryDocument
>("RoleOptions", RoleOptionsQueryDocument);
