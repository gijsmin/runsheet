import { RoleDetailFragment } from "@/graphql/fragments/role-detail";
import { graphql } from "@/lib/graphql";

export const UpdateRoleMutation = graphql(
  `
    mutation UpdateRole($roleId: ID!, $input: UpdateRoleInput!) {
      updateRole(roleId: $roleId, input: $input) {
        ...RoleDetail
      }
    }
  `,
  [RoleDetailFragment],
);
