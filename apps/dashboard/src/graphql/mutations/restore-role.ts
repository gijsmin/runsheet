import { RoleDetailFragment } from "@/graphql/fragments/role-detail";
import { graphql } from "@/lib/graphql";

export const RestoreRoleMutation = graphql(
  `
    mutation RestoreRole($roleId: ID!) {
      restoreRole(roleId: $roleId) {
        ...RoleDetail
      }
    }
  `,
  [RoleDetailFragment],
);
