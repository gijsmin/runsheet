import type {
  TemplateFilter,
  TemplateListRow,
  TemplateTypeFilter,
} from "../types";
import { TemplateMobileRow } from "./template-mobile-row";
import { TemplateMobileSummary } from "./template-mobile-summary";
import { TemplateStatusTabs } from "./template-status-tabs";
import { TemplateTypeFilter as TemplateTypeFilterControl } from "./template-type-filter";

/**
 * Mobile list body: a compact filter row (status segment + type popover), an
 * at-a-glance summary, then stacked cards. The desktop table is never rendered
 * on mobile.
 */
export const TemplateMobileList = ({
  rows,
  statusFilter,
  typeFilter,
  statusCounts,
  typeCounts,
  connectedCount,
  onStatusFilterChange,
  onTypeFilterChange,
  onSelect,
}: {
  rows: readonly TemplateListRow[];
  statusFilter: TemplateFilter;
  typeFilter: TemplateTypeFilter;
  statusCounts: Record<TemplateFilter, number>;
  typeCounts: Record<TemplateTypeFilter, number>;
  connectedCount: number;
  onStatusFilterChange: (value: TemplateFilter) => void;
  onTypeFilterChange: (value: TemplateTypeFilter) => void;
  onSelect: (id: string) => void;
}) => (
  <div className="flex flex-1 flex-col">
    <div className="flex items-center gap-2 border-border-1 border-b px-4 py-2.5">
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
    </div>
    <TemplateMobileSummary
      activeCount={statusCounts.active}
      archivedCount={statusCounts.archived}
      connectedCount={connectedCount}
    />
    <div className="flex flex-col">
      {rows.map((row) => (
        <TemplateMobileRow key={row.id} row={row} onSelect={onSelect} />
      ))}
    </div>
  </div>
);
