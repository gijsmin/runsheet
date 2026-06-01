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
