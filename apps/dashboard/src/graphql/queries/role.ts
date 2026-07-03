import { RoleRowFragment } from "@/graphql/fragments/role-row";
import { graphql } from "@/lib/graphql";

const RoleQueryDocument = graphql(
  `
    query Role($workspaceId: ID!, $roleId: ID!) {
      role(workspaceId: $workspaceId, roleId: $roleId) {
        ...RoleRow
      }
    }
  `,
  [RoleRowFragment],
);

export const RoleQuery = graphql.persisted<typeof RoleQueryDocument>(
  "Role",
  RoleQueryDocument,
);
