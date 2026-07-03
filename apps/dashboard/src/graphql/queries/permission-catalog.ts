import { PermissionFragment } from "@/graphql/fragments/permission";
import { graphql } from "@/lib/graphql";

const PermissionCatalogQueryDocument = graphql(
  `
    query PermissionCatalog($workspaceId: ID!) {
      permissionCatalog(workspaceId: $workspaceId) {
        ...PermissionFields
      }
    }
  `,
  [PermissionFragment],
);

export const PermissionCatalogQuery = graphql.persisted<
  typeof PermissionCatalogQueryDocument
>("PermissionCatalog", PermissionCatalogQueryDocument);
