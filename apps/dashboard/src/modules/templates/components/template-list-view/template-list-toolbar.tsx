import { useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import { SearchIcon } from "lucide-react";
import type { TemplateFilter, TemplateTypeFilter } from "../types";
import { TemplateStatusTabs } from "./template-status-tabs";
import { TemplateTypeFilter as TemplateTypeFilterControl } from "./template-type-filter";

/**
 * Desktop toolbar: search (name + description) · status tabs with full-list
 * counts · type facet popover · right-aligned filtered count. Stays visible in
 * the no-results state; suppressed only in the true-empty state.
 */
export const TemplateListToolbar = ({
  search,
  statusFilter,
  typeFilter,
  statusCounts,
  typeCounts,
  totalCount,
  onSearchChange,
  onStatusFilterChange,
  onTypeFilterChange,
}: {
  search: string;
  statusFilter: TemplateFilter;
  typeFilter: TemplateTypeFilter;
  statusCounts: Record<TemplateFilter, number>;
  typeCounts: Record<TemplateTypeFilter, number>;
  totalCount: number;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: TemplateFilter) => void;
  onTypeFilterChange: (value: TemplateTypeFilter) => void;
}) => {
  const t = useTranslation();
  return (
    <div className="flex flex-col gap-2.5 border-border-1 border-b px-3 py-2.5 sm:flex-row sm:items-center sm:gap-3 sm:px-4">
      <div className="relative min-w-0 sm:w-64">
        <SearchIcon
          className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-2.5 size-3.5 text-text-3"
          aria-hidden="true"
        />
        <Input
          value={search}
          placeholder={t("templates.list.searchPlaceholder")}
          aria-label={t("templates.list.searchPlaceholder")}
          className="h-8 bg-surface pl-8 text-sm"
          onChange={(event) => onSearchChange(event.currentTarget.value)}
        />
      </div>
      <TemplateStatusTabs
        value={statusFilter}
        counts={statusCounts}
        onChange={onStatusFilterChange}
      />
      <TemplateTypeFilterControl
        value={typeFilter}
        counts={typeCounts}
        onChange={onTypeFilterChange}
      />
      <span className="text-text-3 text-xs tabular-nums sm:ml-auto">
        {t("templates.list.countLabel", { count: totalCount })}
      </span>
    </div>
  );
};
