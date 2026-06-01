import { useTranslation } from "@runsheet/i18n";
import { EmptyStateCard } from "@runsheet/ui/components/feedback/empty-state-card";
import { Button } from "@runsheet/ui/components/ui/button";
import { Input } from "@runsheet/ui/components/ui/input";
import { Switch } from "@runsheet/ui/components/ui/switch";
import { cn } from "@runsheet/ui/lib/utils";
import {
  ChevronDownIcon,
  ChevronRightIcon,
  SearchIcon,
  ShieldIcon,
} from "lucide-react";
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
  groupPermissionsForEditor,
  setPermissionGroupInDraft,
  setPermissionInDraft,
  toggleExpandedPermissionCategory,
} from "@/modules/workspaces/roles/lib/permission-draft-editor-model";
import {
  filterPermissionsForRoleScope,
  type RoleScopeValue,
} from "@/modules/workspaces/roles/lib/scope-aware-key-filter";

type PermissionDraftEditorPermission = {
  key: string;
  label: string;
  description: string;
  category: string;
};

type LocalizedPermission = PermissionDraftEditorPermission & {
  searchText: string;
};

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
  const [filter, setFilter] = useState<"all" | "enabled" | "disabled">("all");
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

  const normalizedQuery = deferredQuery.trim().toLowerCase();
  const filteredPermissions = useMemo(
    () =>
      localizedPermissions
        .filter((permission) =>
          normalizedQuery.length === 0
            ? true
            : permission.searchText.includes(normalizedQuery),
        )
        .filter((permission) => {
          if (filter === "enabled")
            return selectedPermissionKeys.has(permission.key);
          if (filter === "disabled")
            return !selectedPermissionKeys.has(permission.key);
          return true;
        }),
    [filter, localizedPermissions, normalizedQuery, selectedPermissionKeys],
  );
  const groups = useMemo(
    () => groupPermissionsForEditor(filteredPermissions),
    [filteredPermissions],
  );
  const selectedAvailableCount = useMemo(
    () =>
      localizedPermissions.filter((permission) =>
        selectedPermissionKeys.has(permission.key),
      ).length,
    [localizedPermissions, selectedPermissionKeys],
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
    (
      groupPermissions: readonly PermissionDraftEditorPermission[],
      enabled: boolean,
    ) => {
      onSelectedPermissionKeysChange((current) =>
        setPermissionGroupInDraft(current, groupPermissions, enabled),
      );
    },
    [onSelectedPermissionKeysChange],
  );

  return (
    <div className={cn("grid gap-3", className)}>
      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <div className="relative min-w-0 flex-1">
          <SearchIcon
            className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 size-4 text-text-3"
            aria-hidden="true"
          />
          <Input
            value={query}
            placeholder={t("roles.permissions.searchPlaceholder")}
            aria-label={t("roles.permissions.searchLabel")}
            className="h-8 rounded-md pl-9 text-xs"
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
        </div>
        <div className="inline-flex h-8 items-center rounded-lg border border-border-2 bg-surface p-0.5">
          {(["all", "enabled", "disabled"] as const).map((value) => (
            <Button
              key={value}
              type="button"
              variant="ghost"
              size="xs"
              aria-pressed={filter === value}
              className={cn(
                "h-6 rounded-md px-2.5 text-xxs text-text-2 hover:text-foreground",
                filter === value && "bg-surface-3 text-foreground shadow-xs",
              )}
              onClick={() => setFilter(value)}
            >
              {value === "all"
                ? t("roles.permissions.all")
                : value === "enabled"
                  ? t("roles.permissions.enabled")
                  : t("roles.permissions.disabled")}
            </Button>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex h-8 items-center gap-2 rounded-md border border-border-1 bg-surface-2 px-3 text-xxs text-text-2">
          <span className="size-1.5 rounded-full bg-brand" />
          <span>
            {t("roles.permissions.summary", {
              enabled: selectedAvailableCount,
              total: localizedPermissions.length,
            })}
          </span>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="xs"
            className="h-7 rounded-md px-2.5 text-xxs"
            onClick={() =>
              setExpanded(new Set(groups.map((group) => group.category)))
            }
          >
            {t("roles.permissions.expandAll")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="xs"
            className="h-7 rounded-md px-2.5 text-xxs"
            onClick={() => setExpanded(new Set())}
          >
            {t("roles.permissions.collapseAll")}
          </Button>
        </div>
      </div>
      {groups.length === 0 ? (
        <EmptyStateCard
          variant="muted"
          size="compact"
          title={t("roles.permissions.empty")}
        />
      ) : (
        groups.map((group) => {
          const enabledCount = group.permissions.filter((permission) =>
            selectedPermissionKeys.has(permission.key),
          ).length;
          const open = expanded.has(group.category);
          const allEnabled = enabledCount === group.permissions.length;
          const label = categoryLabel(group.category, t);
          return (
            <section
              key={group.category}
              className="overflow-hidden rounded-[10px] border border-border-1 bg-surface"
            >
              <div className="flex w-full items-center gap-3 px-4 py-3 hover:bg-hover">
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  aria-expanded={open}
                  onClick={() =>
                    setExpanded((current) =>
                      toggleExpandedPermissionCategory(current, group.category),
                    )
                  }
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-md bg-surface-3 text-text-2">
                    <ShieldIcon className="size-3.5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="font-medium">{label}</span>
                      <span className="rounded-full bg-surface-3 px-2 py-0.5 text-or text-text-3">
                        {t("roles.permissions.categoryCount", {
                          enabled: enabledCount,
                          total: group.permissions.length,
                        })}
                      </span>
                    </span>
                  </span>
                  {open ? (
                    <ChevronDownIcon
                      aria-hidden="true"
                      className="size-4 text-text-3"
                    />
                  ) : (
                    <ChevronRightIcon
                      aria-hidden="true"
                      className="size-4 text-text-3"
                    />
                  )}
                </button>
                <Switch
                  checked={allEnabled}
                  disabled={!canEdit}
                  aria-disabled={!canEdit}
                  aria-label={t("roles.permissions.toggleCategory", {
                    category: label,
                  })}
                  onCheckedChange={(checked) => {
                    if (!canEdit) return;
                    setPermissionGroupKeys(group.permissions, checked);
                  }}
                />
              </div>
              {open ? (
                <div className="divide-y divide-border-1 border-border-1 border-t">
                  {group.permissions.map((permission) => {
                    const checked = selectedPermissionKeys.has(permission.key);
                    return (
                      <div
                        key={permission.key}
                        className={cn(
                          "flex items-center gap-3 px-4 py-3",
                          canEdit && "cursor-pointer hover:bg-hover",
                        )}
                      >
                        <Switch
                          checked={checked}
                          disabled={!canEdit}
                          aria-disabled={!canEdit}
                          aria-label={t(
                            checked
                              ? "roles.permissions.togglePermissionEnabled"
                              : "roles.permissions.togglePermissionDisabled",
                            { permissionName: permission.label },
                          )}
                          onCheckedChange={(next) => {
                            if (!canEdit) return;
                            setPermissionKey(permission.key, next);
                          }}
                        />
                        <span className="min-w-0">
                          <span className="block text-xs font-medium">
                            {permission.label}
                          </span>
                          <span className="block text-xxs text-text-3">
                            {permission.description}
                          </span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </section>
          );
        })
      )}
    </div>
  );
});

const categoryLabel = (
  category: string,
  t: ReturnType<typeof useTranslation>,
): string => {
  switch (category) {
    case "workspace":
      return t("roles.permissions.category.workspace");
    case "members":
      return t("roles.permissions.category.members");
    case "roles":
      return t("roles.permissions.category.roles");
    case "events":
      return t("roles.permissions.category.events");
    case "guestlists":
      return t("roles.permissions.category.guestlists");
    case "items":
      return t("roles.permissions.category.items");
    case "attendees":
      return t("roles.permissions.category.attendees");
    case "activity":
      return t("roles.permissions.category.activity");
    default:
      return category;
  }
};
