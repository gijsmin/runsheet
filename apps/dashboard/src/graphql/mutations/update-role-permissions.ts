import { RoleRowFragment } from "@/graphql/fragments/role-row";
import { graphql } from "@/lib/graphql";

export const UpdateRolePermissionsMutation = graphql(
  `
    mutation UpdateRolePermissions($roleId: ID!, $permissionKeys: [String!]!) {
      updateRolePermissions(roleId: $roleId, permissionKeys: $permissionKeys) {
        ...RoleRow
      }
    }
  `,
  [RoleRowFragment],
);
