import { RoleRowFragment } from "@/graphql/fragments/role-row";
import { graphql } from "@/lib/graphql";

const CreateRoleMutationDocument = graphql(
  `
    mutation CreateRole($workspaceId: ID!, $input: CreateRoleInput!) {
      createRole(workspaceId: $workspaceId, input: $input) {
        ...RoleRow
      }
    }
  `,
  [RoleRowFragment],
);

export const CreateRoleMutation = graphql.persisted<
  typeof CreateRoleMutationDocument
>("CreateRole", CreateRoleMutationDocument);
