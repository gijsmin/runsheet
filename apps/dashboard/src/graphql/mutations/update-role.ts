import { RoleRowFragment } from "@/graphql/fragments/role-row";
import { graphql } from "@/lib/graphql";

export const UpdateRoleMutation = graphql(
  `
    mutation UpdateRole($roleId: ID!, $input: UpdateRoleInput!) {
      updateRole(roleId: $roleId, input: $input) {
        ...RoleRow
      }
    }
  `,
  [RoleRowFragment],
);
