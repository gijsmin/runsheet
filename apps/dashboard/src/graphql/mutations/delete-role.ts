import { RoleRowFragment } from "@/graphql/fragments/role-row";
import { graphql } from "@/lib/graphql";

export const DeleteRoleMutation = graphql(
  `
    mutation DeleteRole($roleId: ID!) {
      deleteRole(roleId: $roleId) {
        ...RoleRow
      }
    }
  `,
  [RoleRowFragment],
);
