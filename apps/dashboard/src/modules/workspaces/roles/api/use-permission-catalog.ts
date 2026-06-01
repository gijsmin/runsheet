import { useQuery } from "urql";
import type { PermissionFragment } from "@/graphql/fragments/permission";
import { PermissionCatalogQuery } from "@/graphql/queries/permission-catalog";
import type { FragmentOf } from "@/lib/graphql";

type PermissionCatalogItem = FragmentOf<typeof PermissionFragment>;

const EMPTY_PERMISSION_CATALOG: readonly PermissionCatalogItem[] = [];

/**
 * Loads the permission catalog after verifying workspace access.
 *
 * The catalog is server-seeded and effectively static within a session.
 * Mutations that change a role's permission set go through
 * `updateRolePermissions`, which the urql cache update for that mutation
 * handles independently of the catalog. Call `refetch()` if you need to force
 * a fresh read.
 */
export const usePermissionCatalog = (workspaceId: string | null) => {
  const [result, reexecuteQuery] = useQuery({
    query: PermissionCatalogQuery,
    variables: { workspaceId: workspaceId ?? "" },
    pause: !workspaceId,
  });

  return {
    permissions: result.data?.permissionCatalog ?? EMPTY_PERMISSION_CATALOG,
    fetching: result.fetching,
    error: result.error,
    refetch: () => reexecuteQuery({ requestPolicy: "network-only" }),
  };
};
