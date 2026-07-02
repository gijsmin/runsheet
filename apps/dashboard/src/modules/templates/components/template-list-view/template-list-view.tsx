import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import {
  WorkspaceMain,
  WorkspaceRoot,
} from "@runsheet/ui/components/layout/workspace";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
import { Skeleton } from "@runsheet/ui/components/ui/skeleton";
import type {
  TemplateFilter,
  TemplateListRow,
  TemplateType,
  TemplateTypeFilter,
} from "../types";
import { TemplateCreateSheet } from "./template-create-sheet";
import { TemplateEmptyState } from "./template-empty-state";
import { TemplateListActions } from "./template-list-actions";
import { TemplateListBreadcrumb } from "./template-list-breadcrumb";
import { TemplateListToolbar } from "./template-list-toolbar";
import { TemplateMobileList } from "./template-mobile-list";
import { TemplateNoResults } from "./template-no-results";
import { TemplateTableSurface } from "./template-table-surface";

export type TemplateListViewProps = {
  rows: readonly TemplateListRow[];
  totalCount: number;
  filteredCount: number;
  statusFilter: TemplateFilter;
  typeFilter: TemplateTypeFilter;
  search: string;
  statusCounts: Record<TemplateFilter, number>;
  typeCounts: Record<TemplateTypeFilter, number>;
  connectedCount: number;
  fetching: boolean;
  hasError: boolean;
  canManage: boolean;
  canOpenAssignments: boolean;
  isMobile: boolean;
  createSheetOpen: boolean;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: TemplateFilter) => void;
  onTypeFilterChange: (value: TemplateTypeFilter) => void;
  onClearFilters: () => void;
  onSelect: (id: string) => void;
  onCreate: (type: TemplateType) => void;
  onDuplicate: (id: string) => void;
  onArchive: (id: string) => void;
  onRestore: (id: string) => void;
  onOpenCreateSheet: () => void;
  onCreateSheetOpenChange: (open: boolean) => void;
  onOpenAssignments: () => void;
};

/**
 * Presentational templates list. The container derives every prop and owns the
 * `isMobile` decision, so this tree is router/urql-free and fully storyable: a
 * true-empty state (no toolbar) vs. a no-results state (toolbar stays) vs. the
 * desktop table or the mobile card list.
 */
export const TemplateListView = ({
  rows,
  totalCount,
  filteredCount,
  statusFilter,
  typeFilter,
  search,
  statusCounts,
  typeCounts,
  connectedCount,
  fetching,
  hasError,
  canManage,
  canOpenAssignments,
  isMobile,
  createSheetOpen,
  onSearchChange,
  onStatusFilterChange,
  onTypeFilterChange,
  onClearFilters,
  onSelect,
  onCreate,
  onDuplicate,
  onArchive,
  onRestore,
  onOpenCreateSheet,
  onCreateSheetOpenChange,
  onOpenAssignments,
}: TemplateListViewProps) => {
  const t = useTranslation();
  const isEmpty = totalCount === 0;

  return (
    <>
      <WorkspaceRoot>
        <WorkspaceMain className="flex-1">
          <WorkspacePaneTopbar
            showSidebarTrigger
            sidebarTriggerLabel={t("shell.topbar.openSidebar")}
            title={
              isMobile ? (
                t("templates.title")
              ) : (
                <TemplateListBreadcrumb count={filteredCount} />
              )
            }
            action={
              <TemplateListActions
                canManage={canManage}
                canOpenAssignments={canOpenAssignments}
                isMobile={isMobile}
                isEmpty={isEmpty}
                onCreate={onCreate}
                onOpenCreateSheet={onOpenCreateSheet}
                onOpenAssignments={onOpenAssignments}
              />
            }
          />
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-canvas">
            <TemplateListBody
              rows={rows}
              filteredCount={filteredCount}
              statusFilter={statusFilter}
              typeFilter={typeFilter}
              search={search}
              statusCounts={statusCounts}
              typeCounts={typeCounts}
              connectedCount={connectedCount}
              fetching={fetching}
              hasError={hasError}
              isEmpty={isEmpty}
              isMobile={isMobile}
              canManage={canManage}
              onSearchChange={onSearchChange}
              onStatusFilterChange={onStatusFilterChange}
              onTypeFilterChange={onTypeFilterChange}
              onClearFilters={onClearFilters}
              onSelect={onSelect}
              onCreate={onCreate}
              onDuplicate={onDuplicate}
              onArchive={onArchive}
              onRestore={onRestore}
            />
          </div>
        </WorkspaceMain>
      </WorkspaceRoot>
      <TemplateCreateSheet
        open={createSheetOpen}
        onOpenChange={onCreateSheetOpenChange}
        onCreate={onCreate}
      />
    </>
  );
};

type TemplateListBodyProps = Pick<
  TemplateListViewProps,
  | "rows"
  | "filteredCount"
  | "statusFilter"
  | "typeFilter"
  | "search"
  | "statusCounts"
  | "typeCounts"
  | "connectedCount"
  | "fetching"
  | "hasError"
  | "isMobile"
  | "canManage"
  | "onSearchChange"
  | "onStatusFilterChange"
  | "onTypeFilterChange"
  | "onClearFilters"
  | "onSelect"
  | "onCreate"
  | "onDuplicate"
  | "onArchive"
  | "onRestore"
> & {
  isEmpty: boolean;
};

const TemplateListBody = ({
  rows,
  filteredCount,
  statusFilter,
  typeFilter,
  search,
  statusCounts,
  typeCounts,
  connectedCount,
  fetching,
  hasError,
  isEmpty,
  isMobile,
  canManage,
  onSearchChange,
  onStatusFilterChange,
  onTypeFilterChange,
  onClearFilters,
  onSelect,
  onCreate,
  onDuplicate,
  onArchive,
  onRestore,
}: TemplateListBodyProps) => {
  const t = useTranslation();

  if (fetching) {
    return (
      <div className="flex flex-col gap-2 p-4">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    );
  }

  if (hasError) {
    return (
      <AlertMessage tone="error" className="m-4">
        {t("templates.list.error")}
      </AlertMessage>
    );
  }

  if (isEmpty) {
    return <TemplateEmptyState canCreate={canManage} onCreate={onCreate} />;
  }

  if (isMobile) {
    return filteredCount === 0 ? (
      <TemplateNoResults onClearFilters={onClearFilters} />
    ) : (
      <TemplateMobileList
        rows={rows}
        statusFilter={statusFilter}
        typeFilter={typeFilter}
        statusCounts={statusCounts}
        typeCounts={typeCounts}
        connectedCount={connectedCount}
        onStatusFilterChange={onStatusFilterChange}
        onTypeFilterChange={onTypeFilterChange}
        onSelect={onSelect}
      />
    );
  }

  return (
    <>
      <TemplateListToolbar
        search={search}
        statusFilter={statusFilter}
        typeFilter={typeFilter}
        statusCounts={statusCounts}
        typeCounts={typeCounts}
        totalCount={filteredCount}
        onSearchChange={onSearchChange}
        onStatusFilterChange={onStatusFilterChange}
        onTypeFilterChange={onTypeFilterChange}
      />
      {filteredCount === 0 ? (
        <TemplateNoResults onClearFilters={onClearFilters} />
      ) : (
        <TemplateTableSurface
          rows={rows}
          canManage={canManage}
          onSelect={onSelect}
          onDuplicate={onDuplicate}
          onArchive={onArchive}
          onRestore={onRestore}
        />
      )}
    </>
  );
};
