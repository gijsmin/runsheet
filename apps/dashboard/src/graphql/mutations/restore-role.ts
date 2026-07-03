import { RoleRowFragment } from "@/graphql/fragments/role-row";
import { graphql } from "@/lib/graphql";

const RestoreRoleMutationDocument = graphql(
  `
    mutation RestoreRole($roleId: ID!) {
      restoreRole(roleId: $roleId) {
        ...RoleRow
      }
    }
  `,
  [RoleRowFragment],
);

export const RestoreRoleMutation = graphql.persisted<
  typeof RestoreRoleMutationDocument
>("RestoreRole", RestoreRoleMutationDocument);
