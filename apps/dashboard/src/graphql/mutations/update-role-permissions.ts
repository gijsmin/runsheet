import { RoleDetailFragment } from "@/graphql/fragments/role-detail";
import { graphql } from "@/lib/graphql";

export const UpdateRolePermissionsMutation = graphql(
  `
    mutation UpdateRolePermissions($roleId: ID!, $permissionKeys: [String!]!) {
      updateRolePermissions(roleId: $roleId, permissionKeys: $permissionKeys) {
        ...RoleDetail
      }
    }
  `,
  [RoleDetailFragment],
);
