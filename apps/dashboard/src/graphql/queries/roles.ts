import { RoleRowFragment } from "@/graphql/fragments/role-row";
import { graphql } from "@/lib/graphql";

export const RolesQuery = graphql(
  `
    query Roles($workspaceId: ID!, $scope: RoleScope, $includeDeleted: Boolean) {
      roles(
        workspaceId: $workspaceId
        scope: $scope
        includeDeleted: $includeDeleted
      ) {
        ...RoleRow
      }
    }
  `,
  [RoleRowFragment],
);
