import { RoleDetailFragment } from "@/graphql/fragments/role-detail";
import { graphql } from "@/lib/graphql";

export const CreateRoleMutation = graphql(
  `
    mutation CreateRole($workspaceId: ID!, $input: CreateRoleInput!) {
      createRole(workspaceId: $workspaceId, input: $input) {
        ...RoleDetail
      }
    }
  `,
  [RoleDetailFragment],
);
