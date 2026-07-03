import { RoleRowFragment } from "@/graphql/fragments/role-row";
import { graphql } from "@/lib/graphql";

const UpdateRolePermissionsMutationDocument = graphql(
  `
    mutation UpdateRolePermissions($roleId: ID!, $permissionKeys: [String!]!) {
      updateRolePermissions(roleId: $roleId, permissionKeys: $permissionKeys) {
        ...RoleRow
      }
    }
  `,
  [RoleRowFragment],
);

export const UpdateRolePermissionsMutation = graphql.persisted<
  typeof UpdateRolePermissionsMutationDocument
>("UpdateRolePermissions", UpdateRolePermissionsMutationDocument);
