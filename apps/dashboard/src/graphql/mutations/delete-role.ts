import { RoleRowFragment } from "@/graphql/fragments/role-row";
import { graphql } from "@/lib/graphql";

const DeleteRoleMutationDocument = graphql(
  `
    mutation DeleteRole($roleId: ID!) {
      deleteRole(roleId: $roleId) {
        ...RoleRow
      }
    }
  `,
  [RoleRowFragment],
);

export const DeleteRoleMutation = graphql.persisted<
  typeof DeleteRoleMutationDocument
>("DeleteRole", DeleteRoleMutationDocument);
