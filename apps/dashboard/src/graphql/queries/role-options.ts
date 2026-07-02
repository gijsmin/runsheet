import { graphql } from "@/lib/graphql";

export const RoleOptionsQuery = graphql(`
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
