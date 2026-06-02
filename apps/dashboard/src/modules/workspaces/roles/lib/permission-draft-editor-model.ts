const DEFAULT_PERMISSION_CATEGORY_ORDER = [
  "workspace",
  "members",
  "roles",
  "events",
  "activity",
] as const;

export type PermissionEditorCategoryGroup<
  TPermission extends { category: string; key: string },
> = {
  category: string;
  permissions: TPermission[];
};

export type PermissionEditorFilter = "all" | "enabled" | "disabled";

export type PermissionEditorViewModelPermission = {
  key: string;
  category: string;
  searchText: string;
};

export type PermissionEditorViewModel<
  TPermission extends PermissionEditorViewModelPermission,
> = {
  filteredPermissions: TPermission[];
  groups: PermissionEditorCategoryGroup<TPermission>[];
  selectedAvailableCount: number;
};

export const groupPermissionsForEditor = <
  TPermission extends { category: string; key: string },
>(
  permissions: readonly TPermission[],
): PermissionEditorCategoryGroup<TPermission>[] => {
  const byCategory = new Map<string, TPermission[]>();
  const categoryOrder: string[] = [...DEFAULT_PERMISSION_CATEGORY_ORDER];
  for (const permission of permissions) {
    if (!byCategory.has(permission.category)) {
      byCategory.set(permission.category, []);
      if (!categoryOrder.includes(permission.category)) {
        categoryOrder.push(permission.category);
      }
    }
    byCategory.get(permission.category)?.push(permission);
  }
  return categoryOrder
    .map((category) => ({
      category,
      permissions: byCategory.get(category) ?? [],
    }))
    .filter((group) => group.permissions.length > 0);
};

export const buildPermissionEditorViewModel = <
  TPermission extends PermissionEditorViewModelPermission,
>(args: {
  permissions: readonly TPermission[];
  selectedPermissionKeys: ReadonlySet<string>;
  query: string;
  filter: PermissionEditorFilter;
}): PermissionEditorViewModel<TPermission> => {
  const normalizedQuery = args.query.trim().toLowerCase();
  const filteredPermissions = args.permissions
    .filter((permission) =>
      normalizedQuery.length === 0
        ? true
        : permission.searchText.includes(normalizedQuery),
    )
    .filter((permission) => {
      if (args.filter === "enabled") {
        return args.selectedPermissionKeys.has(permission.key);
      }
      if (args.filter === "disabled") {
        return !args.selectedPermissionKeys.has(permission.key);
      }
      return true;
    });

  return {
    filteredPermissions,
    groups: groupPermissionsForEditor(filteredPermissions),
    selectedAvailableCount: args.permissions.filter((permission) =>
      args.selectedPermissionKeys.has(permission.key),
    ).length,
  };
};

export const toggleExpandedPermissionCategory = (
  expandedCategories: Set<string>,
  category: string,
): Set<string> => {
  const next = new Set(expandedCategories);
  if (next.has(category)) next.delete(category);
  else next.add(category);
  return next;
};

export const setPermissionInDraft = (
  selectedPermissionKeys: Set<string>,
  permissionKey: string,
  enabled: boolean,
): Set<string> => {
  const next = new Set(selectedPermissionKeys);
  if (enabled) next.add(permissionKey);
  else next.delete(permissionKey);
  return next;
};

export const setPermissionGroupInDraft = (
  selectedPermissionKeys: Set<string>,
  permissions: readonly { key: string }[],
  enabled: boolean,
): Set<string> => {
  const next = new Set(selectedPermissionKeys);
  for (const permission of permissions) {
    if (enabled) next.add(permission.key);
    else next.delete(permission.key);
  }
  return next;
};
