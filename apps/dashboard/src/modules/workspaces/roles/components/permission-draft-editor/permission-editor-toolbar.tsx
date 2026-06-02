import type { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Input } from "@runsheet/ui/components/ui/input";
import { cn } from "@runsheet/ui/lib/utils";
import { SearchIcon } from "lucide-react";
import type { PermissionEditorFilter } from "@/modules/workspaces/roles/lib/permission-draft-editor-model";

type PermissionEditorToolbarProps = {
  query: string;
  filter: PermissionEditorFilter;
  selectedAvailableCount: number;
  availablePermissionCount: number;
  canExpand: boolean;
  t: ReturnType<typeof useTranslation>;
  onQueryChange: (query: string) => void;
  onFilterChange: (filter: PermissionEditorFilter) => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
};

export const PermissionEditorToolbar = ({
  query,
  filter,
  selectedAvailableCount,
  availablePermissionCount,
  canExpand,
  t,
  onQueryChange,
  onFilterChange,
  onExpandAll,
  onCollapseAll,
}: PermissionEditorToolbarProps) => (
  <>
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
          onChange={(event) => onQueryChange(event.currentTarget.value)}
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
            onClick={() => onFilterChange(value)}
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
            total: availablePermissionCount,
          })}
        </span>
      </div>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="xs"
          className="h-7 rounded-md px-2.5 text-xxs"
          disabled={!canExpand}
          onClick={onExpandAll}
        >
          {t("roles.permissions.expandAll")}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="xs"
          className="h-7 rounded-md px-2.5 text-xxs"
          disabled={!canExpand}
          onClick={onCollapseAll}
        >
          {t("roles.permissions.collapseAll")}
        </Button>
      </div>
    </div>
  </>
);
