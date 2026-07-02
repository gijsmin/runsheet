import { RoleRowFragment } from "@/graphql/fragments/role-row";
import { graphql } from "@/lib/graphql";

export const CreateRoleMutation = graphql(
  `
    mutation CreateRole($workspaceId: ID!, $input: CreateRoleInput!) {
      createRole(workspaceId: $workspaceId, input: $input) {
        ...RoleRow
      }
    }
  `,
  [RoleRowFragment],
);
