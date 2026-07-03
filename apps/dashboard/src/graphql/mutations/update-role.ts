import { RoleRowFragment } from "@/graphql/fragments/role-row";
import { graphql } from "@/lib/graphql";

const UpdateRoleMutationDocument = graphql(
  `
    mutation UpdateRole($roleId: ID!, $input: UpdateRoleInput!) {
      updateRole(roleId: $roleId, input: $input) {
        ...RoleRow
      }
    }
  `,
  [RoleRowFragment],
);

export const UpdateRoleMutation = graphql.persisted<
  typeof UpdateRoleMutationDocument
>("UpdateRole", UpdateRoleMutationDocument);
