import { RoleRowFragment } from "@/graphql/fragments/role-row";
import { graphql } from "@/lib/graphql";

export const RoleQuery = graphql(
  `
    query Role($workspaceId: ID!, $roleId: ID!) {
      role(workspaceId: $workspaceId, roleId: $roleId) {
        ...RoleRow
      }
    }
  `,
  [RoleRowFragment],
);
