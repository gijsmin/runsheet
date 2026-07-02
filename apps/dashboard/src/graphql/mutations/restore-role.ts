import { RoleRowFragment } from "@/graphql/fragments/role-row";
import { graphql } from "@/lib/graphql";

export const RestoreRoleMutation = graphql(
  `
    mutation RestoreRole($roleId: ID!) {
      restoreRole(roleId: $roleId) {
        ...RoleRow
      }
    }
  `,
  [RoleRowFragment],
);
