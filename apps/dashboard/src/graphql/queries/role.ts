import { RoleDetailFragment } from "@/graphql/fragments/role-detail";
import { graphql } from "@/lib/graphql";

export const RoleQuery = graphql(
  `
    query Role($workspaceId: ID!, $roleId: ID!) {
      role(workspaceId: $workspaceId, roleId: $roleId) {
        ...RoleDetail
      }
    }
  `,
  [RoleDetailFragment],
);
