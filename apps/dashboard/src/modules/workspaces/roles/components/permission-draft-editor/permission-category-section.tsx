import type { useTranslation } from "@runsheet/i18n";
import { Switch } from "@runsheet/ui/components/ui/switch";
import { cn } from "@runsheet/ui/lib/utils";
import { ChevronDownIcon, ChevronRightIcon, ShieldIcon } from "lucide-react";
import { categoryLabel } from "./category-label";
import type { LocalizedPermission } from "./types";

type PermissionCategorySectionProps = {
  category: string;
  permissions: readonly LocalizedPermission[];
  selectedPermissionKeys: ReadonlySet<string>;
  open: boolean;
  canEdit: boolean;
  t: ReturnType<typeof useTranslation>;
  onToggleOpen: (category: string) => void;
  onToggleCategory: (
    permissions: readonly LocalizedPermission[],
    enabled: boolean,
  ) => void;
  onTogglePermission: (permissionKey: string, enabled: boolean) => void;
};

export const PermissionCategorySection = ({
  category,
  permissions,
  selectedPermissionKeys,
  open,
  canEdit,
  t,
  onToggleOpen,
  onToggleCategory,
  onTogglePermission,
}: PermissionCategorySectionProps) => {
  const enabledCount = permissions.filter((permission) =>
    selectedPermissionKeys.has(permission.key),
  ).length;
  const allEnabled = enabledCount === permissions.length;
  const label = categoryLabel(category, t);

  return (
    <section className="overflow-hidden rounded-[10px] border border-border-1 bg-surface">
      <div className="flex w-full items-center gap-3 px-4 py-3 hover:bg-hover">
        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
          aria-expanded={open}
          onClick={() => onToggleOpen(category)}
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
                  total: permissions.length,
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
            onToggleCategory(permissions, checked);
          }}
        />
      </div>
      {open ? (
        <div className="divide-y divide-border-1 border-border-1 border-t">
          {permissions.map((permission) => {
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
                    onTogglePermission(permission.key, next);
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
};
