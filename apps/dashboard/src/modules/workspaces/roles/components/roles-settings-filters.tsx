import { useTranslation } from "@runsheet/i18n";
import { Badge } from "@runsheet/ui/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@runsheet/ui/components/ui/select";
import { cn } from "@runsheet/ui/lib/utils";
import {
  ArrowDownAZIcon,
  CalendarIcon,
  SearchIcon,
  ShieldIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import type { RoleScopeFilter } from "@/modules/workspaces/roles/api/use-roles";

export type RoleTypeFilter = "all" | "system" | "custom";
export type RoleSortKey = "name" | "assigned" | "updated";
type Translate = ReturnType<typeof useTranslation>;

export const RolesScopeTabs = ({
  scope,
  scopeCounts,
  onScopeChange,
}: {
  scope: RoleScopeFilter;
  scopeCounts: Record<RoleScopeFilter, number>;
  onScopeChange: (scope: RoleScopeFilter) => void;
}) => {
  const t = useTranslation();
  return (
    <div className="flex gap-6 border-border-1 border-b px-5">
      <ScopeTab
        active={scope === "WORKSPACE"}
        icon={<ShieldIcon aria-hidden="true" />}
        label={t("roles.tabs.workspace")}
        count={scopeCounts.WORKSPACE}
        onClick={() => onScopeChange("WORKSPACE")}
      />
      <ScopeTab
        active={scope === "EVENT"}
        icon={<CalendarIcon aria-hidden="true" />}
        label={t("roles.tabs.event")}
        count={scopeCounts.EVENT}
        onClick={() => onScopeChange("EVENT")}
      />
    </div>
  );
};

export const RolesFilterBar = ({
  search,
  typeFilter,
  sort,
  typeCounts,
  onSearchChange,
  onTypeFilterChange,
  onSortChange,
}: {
  search: string;
  typeFilter: RoleTypeFilter;
  sort: RoleSortKey;
  typeCounts: Record<RoleTypeFilter, number>;

  onSearchChange: (search: string) => void;
  onTypeFilterChange: (filter: RoleTypeFilter) => void;
  onSortChange: (sort: RoleSortKey) => void;
}) => {
  const t = useTranslation();
  return (
    <div className="flex flex-col gap-2 overflow-x-auto px-5 py-3 md:flex-row md:items-center">
      <div className="relative w-full md:w-[20rem] md:shrink-0">
        <SearchIcon
          className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 size-4 text-text-3"
          aria-hidden="true"
        />
        <input
          value={search}
          aria-label={t("roles.list.searchLabel")}
          placeholder={t("roles.list.searchPlaceholder")}
          className="h-9 w-full rounded-lg border border-border-2 bg-surface pr-9 pl-9 text-xs outline-none transition-colors placeholder:text-text-4 hover:border-border-3 focus:border-brand focus:ring-3 focus:ring-brand-soft"
          onChange={(event) => onSearchChange(event.currentTarget.value)}
        />
        <span className="-translate-y-1/2 absolute top-1/2 right-2 inline-grid h-5 min-w-5 place-items-center rounded border border-border-2 bg-surface-3 px-1 font-mono text-or text-text-3">
          /
        </span>
      </div>
      <div
        className="inline-flex h-9 w-fit shrink-0 items-center gap-0.5 rounded-lg border border-border-2 bg-surface p-0.5"
        role="tablist"
        aria-label={t("roles.filters.type")}
      >
        {(["all", "system", "custom"] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={typeFilter === value}
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xxs font-medium text-text-2 hover:text-foreground",
              typeFilter === value && "bg-surface-3 text-foreground shadow-xs",
            )}
            onClick={() => onTypeFilterChange(value)}
          >
            {typeFilterLabel(value, t)}
            <span className="text-or text-text-3 tabular-nums">
              {typeCounts[value]}
            </span>
          </button>
        ))}
      </div>
      <FilterSelect
        label={t("roles.filters.sort")}
        value={sort}
        valueLabel={sortLabel(sort, t)}
        icon={<ArrowDownAZIcon aria-hidden="true" />}
        onValueChange={(value) => onSortChange(value as RoleSortKey)}
      >
        <SelectItem value="name">{t("roles.filters.sortName")}</SelectItem>
        <SelectItem value="assigned">
          {t("roles.filters.sortAssignedUsers")}
        </SelectItem>
        <SelectItem value="updated">
          {t("roles.filters.sortLastUpdated")}
        </SelectItem>
      </FilterSelect>
    </div>
  );
};

export const toSearchScope = (scope: RoleScopeFilter): "workspace" | "event" =>
  scope === "EVENT" ? "event" : "workspace";

const ScopeTab = ({
  active,
  icon,
  label,
  count,
  onClick,
}: {
  active: boolean;
  icon: ReactNode;
  label: string;
  count: number;
  onClick: () => void;
}) => (
  <button
    type="button"
    role="tab"
    aria-selected={active}
    className={cn(
      "relative inline-flex h-11 shrink-0 items-center gap-2 text-xs font-medium text-text-2 transition-colors hover:text-foreground",
      active &&
        "text-foreground after:absolute after:right-0 after:bottom-[-1px] after:left-0 after:h-0.5 after:rounded-t after:bg-brand after:content-['']",
    )}
    onClick={onClick}
  >
    <span className="flex size-4 items-center justify-center text-text-3 [&_svg]:size-4">
      {icon}
    </span>
    {label}
    <Badge variant="secondary" className="h-5 rounded-full px-2 text-or">
      {count}
    </Badge>
  </button>
);

const FilterSelect = ({
  label,
  value,
  valueLabel,
  icon,
  children,
  onValueChange,
}: {
  label: string;
  value: string;
  valueLabel: string;
  icon: ReactNode;
  children: ReactNode;
  onValueChange: (value: string) => void;
}) => (
  <Select value={value} onValueChange={(next) => next && onValueChange(next)}>
    <SelectTrigger
      aria-label={label}
      className="h-9 shrink-0 rounded-lg border-border-2 bg-surface px-3 text-xs shadow-none md:w-auto"
    >
      <span className="flex size-4 shrink-0 items-center justify-center text-text-3 [&_svg]:size-4">
        {icon}
      </span>
      <span className="shrink-0 font-medium">{label}</span>
      <span className="min-w-0 truncate text-text-3">{valueLabel}</span>
    </SelectTrigger>
    <SelectContent align="start">{children}</SelectContent>
  </Select>
);

const sortLabel = (sort: RoleSortKey, t: Translate): string => {
  if (sort === "assigned") return t("roles.filters.sortAssignedUsers");
  if (sort === "updated") return t("roles.filters.sortLastUpdated");
  return t("roles.filters.sortName");
};

const typeFilterLabel = (filter: RoleTypeFilter, t: Translate): string => {
  if (filter === "system") return t("roles.filters.system");
  if (filter === "custom") return t("roles.filters.custom");
  return t("roles.filters.all");
};
