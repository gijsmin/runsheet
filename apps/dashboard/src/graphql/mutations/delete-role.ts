import { RoleDetailFragment } from "@/graphql/fragments/role-detail";
import { graphql } from "@/lib/graphql";

export const DeleteRoleMutation = graphql(
  `
    mutation DeleteRole($roleId: ID!) {
      deleteRole(roleId: $roleId) {
        ...RoleDetail
      }
    }
  `,
  [RoleDetailFragment],
);
