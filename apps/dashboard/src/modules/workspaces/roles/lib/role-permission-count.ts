import {
  filterPermissionsForRoleScope,
  type PermissionCatalogLike,
  type RoleScopeValue,
} from "./scope-aware-key-filter";

/** Computes the live permission-count denominator for a role scope. */
export const getPermissionCountDenominator = (
  permissionCatalog: readonly PermissionCatalogLike[],
  scope: RoleScopeValue,
): number => filterPermissionsForRoleScope(permissionCatalog, scope).length;

/** Counts selected keys that are valid for a role scope. */
export const getEnabledPermissionCount = (
  permissionCatalog: readonly PermissionCatalogLike[],
  selectedPermissionKeys: readonly string[],
  scope: RoleScopeValue,
): number => {
  const allowedKeys = new Set(
    filterPermissionsForRoleScope(permissionCatalog, scope).map(
      (permission) => permission.key,
    ),
  );
  return selectedPermissionKeys.filter((key) => allowedKeys.has(key)).length;
};
