import { useTranslation } from "@runsheet/i18n";
import { EmptyStateCard } from "@runsheet/ui/components/feedback/empty-state-card";
import { cn } from "@runsheet/ui/lib/utils";
import {
  memo,
  type SetStateAction,
  useCallback,
  useDeferredValue,
  useMemo,
  useState,
} from "react";
import { getPermissionCopy } from "@/modules/workspaces/roles/lib/permission-copy";
import {
  buildPermissionEditorViewModel,
  type PermissionEditorFilter,
  setPermissionGroupInDraft,
  setPermissionInDraft,
  toggleExpandedPermissionCategory,
} from "@/modules/workspaces/roles/lib/permission-draft-editor-model";
import {
  filterPermissionsForRoleScope,
  type RoleScopeValue,
} from "@/modules/workspaces/roles/lib/scope-aware-key-filter";
import { PermissionCategorySection } from "./permission-category-section";
import { PermissionEditorToolbar } from "./permission-editor-toolbar";
import type {
  LocalizedPermission,
  PermissionDraftEditorPermission,
} from "./types";

type PermissionDraftEditorProps = {
  permissions: readonly PermissionDraftEditorPermission[];
  roleScope: RoleScopeValue;
  selectedPermissionKeys: Set<string>;
  onSelectedPermissionKeysChange: (next: SetStateAction<Set<string>>) => void;
  canEdit: boolean;
  className?: string | undefined;
};

export const PermissionDraftEditor = memo(function PermissionDraftEditor({
  permissions,
  roleScope,
  selectedPermissionKeys,
  onSelectedPermissionKeysChange,
  canEdit,
  className,
}: PermissionDraftEditorProps) {
  const t = useTranslation();
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [filter, setFilter] = useState<PermissionEditorFilter>("all");
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());

  const localizedPermissions = useMemo(
    () =>
      filterPermissionsForRoleScope(permissions, roleScope).map(
        (permission): LocalizedPermission => {
          const copy = getPermissionCopy(permission.key);
          const label = copy ? t(copy.label) : permission.label;
          const description = copy
            ? t(copy.description)
            : permission.description;
          return {
            ...permission,
            label,
            description,
            searchText:
              `${label} ${description} ${permission.key}`.toLowerCase(),
          };
        },
      ),
    [permissions, roleScope, t],
  );

  const viewModel = useMemo(
    () =>
      buildPermissionEditorViewModel({
        permissions: localizedPermissions,
        selectedPermissionKeys,
        query: deferredQuery,
        filter,
      }),
    [deferredQuery, filter, localizedPermissions, selectedPermissionKeys],
  );

  const setPermissionKey = useCallback(
    (permissionKey: string, enabled: boolean) => {
      onSelectedPermissionKeysChange((current) =>
        setPermissionInDraft(current, permissionKey, enabled),
      );
    },
    [onSelectedPermissionKeysChange],
  );

  const setPermissionGroupKeys = useCallback(
    (groupPermissions: readonly LocalizedPermission[], enabled: boolean) => {
      onSelectedPermissionKeysChange((current) =>
        setPermissionGroupInDraft(current, groupPermissions, enabled),
      );
    },
    [onSelectedPermissionKeysChange],
  );

  const toggleCategory = useCallback((category: string) => {
    setExpanded((current) =>
      toggleExpandedPermissionCategory(current, category),
    );
  }, []);

  return (
    <div className={cn("grid gap-3", className)}>
      <PermissionEditorToolbar
        query={query}
        filter={filter}
        selectedAvailableCount={viewModel.selectedAvailableCount}
        availablePermissionCount={localizedPermissions.length}
        canExpand={viewModel.groups.length > 0}
        t={t}
        onQueryChange={setQuery}
        onFilterChange={setFilter}
        onExpandAll={() =>
          setExpanded(new Set(viewModel.groups.map((group) => group.category)))
        }
        onCollapseAll={() => setExpanded(new Set())}
      />
      {viewModel.groups.length === 0 ? (
        <EmptyStateCard
          variant="muted"
          size="compact"
          title={t("roles.permissions.empty")}
        />
      ) : (
        viewModel.groups.map((group) => (
          <PermissionCategorySection
            key={group.category}
            category={group.category}
            permissions={group.permissions}
            selectedPermissionKeys={selectedPermissionKeys}
            open={expanded.has(group.category)}
            canEdit={canEdit}
            t={t}
            onToggleOpen={toggleCategory}
            onToggleCategory={setPermissionGroupKeys}
            onTogglePermission={setPermissionKey}
          />
        ))
      )}
    </div>
  );
});
