import { RoleRowFragment } from "@/graphql/fragments/role-row";
import { graphql } from "@/lib/graphql";

const RolesQueryDocument = graphql(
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

export const RolesQuery = graphql.persisted<typeof RolesQueryDocument>(
  "Roles",
  RolesQueryDocument,
);
