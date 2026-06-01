import { PermissionFragment } from "@/graphql/fragments/permission";
import { graphql } from "@/lib/graphql";

export const PermissionCatalogQuery = graphql(
  `
    query PermissionCatalog($workspaceId: ID!) {
      permissionCatalog(workspaceId: $workspaceId) {
        ...PermissionFields
      }
    }
  `,
  [PermissionFragment],
);
