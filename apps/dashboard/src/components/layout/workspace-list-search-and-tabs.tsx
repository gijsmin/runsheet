import { Input } from "@runsheet/ui/components/ui/input";
import { cn } from "@runsheet/ui/lib/utils";
import { SearchIcon } from "lucide-react";

export type WorkspaceListSearchAndTabsProps<TFilter extends string> = {
  search: string;
  filter: TFilter;
  filterValues: readonly TFilter[];
  searchPlaceholder: string;
  filterAriaLabel: string;
  getFilterLabel: (filter: TFilter) => string;
  onSearchChange: (value: string) => void;
  onFilterChange: (filter: TFilter) => void;
};

/** Shared search + filter-tabs strip for Workspace list panes. Copy and filter
 *  values stay domain-owned; this component only owns the repeated UI shape. */
export const WorkspaceListSearchAndTabs = <TFilter extends string>({
  search,
  filter,
  filterValues,
  searchPlaceholder,
  filterAriaLabel,
  getFilterLabel,
  onSearchChange,
  onFilterChange,
}: WorkspaceListSearchAndTabsProps<TFilter>) => (
  <div className="flex flex-col gap-2 border-border-1 border-b bg-surface-2 p-2.5 sm:flex-row">
    <div className="relative min-w-0 flex-1">
      <SearchIcon
        className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-2.5 size-3.5 text-text-3"
        aria-hidden="true"
      />
      <Input
        value={search}
        placeholder={searchPlaceholder}
        className="h-8 bg-surface pl-8 text-xs"
        onChange={(event) => onSearchChange(event.currentTarget.value)}
      />
    </div>
    <div
      className="inline-flex h-8 shrink-0 rounded-md border border-border bg-surface p-0.5"
      role="group"
      aria-label={filterAriaLabel}
    >
      {filterValues.map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={filter === value}
          className={cn(
            "rounded px-3 text-text-2 text-xs transition-colors hover:text-foreground",
            filter === value &&
              "bg-brand-soft font-medium text-brand-soft-fg hover:text-brand-soft-fg",
          )}
          onClick={() => onFilterChange(value)}
        >
          {getFilterLabel(value)}
        </button>
      ))}
    </div>
  </div>
);
