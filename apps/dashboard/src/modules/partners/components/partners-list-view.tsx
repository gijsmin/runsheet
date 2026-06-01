import { useTranslation } from "@runsheet/i18n";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
import { Button } from "@runsheet/ui/components/ui/button";
import { DataTable, useDataTable } from "@runsheet/ui/data-table";
import { cn } from "@runsheet/ui/lib/utils";
import { Building2Icon, PlusIcon } from "lucide-react";
import type { KeyboardEvent, ReactNode } from "react";
import { WorkspaceDetailLayout } from "@/components/layout/workspace-detail-layout";
import { PartnerAccessLimited } from "@/modules/partners/components/partner-access-limited";
import {
  getErrorDescription,
  getPartnerRowId,
  PartnerMobileRow,
  type PartnerRowActions,
  usePartnersTableColumns,
} from "@/modules/partners/components/partners-list-table";
import { PartnersToolbar } from "@/modules/partners/components/partners-toolbar";
import type { PartnersListSearch } from "@/modules/partners/lib/parse-partner-route";
import type { PartnerStatusCounts } from "@/modules/partners/lib/partner-list-filtering";
import type { PartnerListRow } from "@/modules/partners/lib/partner-row-model";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";

type PartnersListViewProps = {
  workspace: ActiveWorkspace;
  rows: readonly PartnerListRow[];
  totalRowCount: number;
  counts: PartnerStatusCounts;
  isInitialLoading: boolean;
  error: unknown;
  search: PartnersListSearch;
  selectedRowId: string | null;
  isFiltered: boolean;
  canView: boolean;
  canCreate: boolean;
  rowActions: PartnerRowActions;
  detailPane: ReactNode;
  detailActive: boolean;
  onSearchChange: (search: PartnersListSearch) => void;
  onRefetch: () => void;
  onResetFilters: () => void;
  onCreate: () => void;
};

/**
 * Workspace partners list view. Renders the pane topbar, toolbar, data table,
 * and footer from resolved props. The matching container `PartnersListPage`
 * owns the GraphQL hooks, permissions, and search state. When the viewer lacks
 * `partner.view` (`canView === false`) the queries are paused upstream and a
 * static access-limited card replaces the list (the nav stays visible).
 */
export const PartnersListView = ({
  rows,
  totalRowCount,
  counts,
  isInitialLoading,
  error,
  search,
  selectedRowId,
  isFiltered,
  canView,
  canCreate,
  rowActions,
  detailPane,
  detailActive,
  onSearchChange,
  onRefetch,
  onResetFilters,
  onCreate,
}: PartnersListViewProps) => {
  const t = useTranslation();
  const columns = usePartnersTableColumns(rowActions);
  const table = useDataTable<PartnerListRow>({
    name: "partners",
    rows,
    columns,
    totalCount: totalRowCount,
    isInitialLoading,
    error,
    refetch: onRefetch,
    getRowId: getPartnerRowId,
    getRowProps: (row) => {
      const selected = getPartnerRowId(row) === selectedRowId;
      return {
        "aria-current": selected ? ("page" as const) : undefined,
        as: "div",
        className: cn(
          "relative cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-[-2px]",
          selected &&
            "bg-hover dark:bg-hover before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-brand before:content-['']",
        ),
        onClick: () => rowActions.onViewDetails(row),
        onKeyDown: (event: KeyboardEvent) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          rowActions.onViewDetails(row);
        },
        tabIndex: 0,
      };
    },
    mobileRow: ({ row }) => <PartnerMobileRow row={row} />,
    headerClassName:
      "bg-surface-2 px-5 py-3 text-or font-semibold tracking-[0.08em]",
    rowClassName: "min-h-[64px] px-5 py-3 text-xs",
    mobileRowClassName: "px-5 py-4",
  });

  const emptyActions = canCreate ? (
    <Button type="button" size="sm" onClick={onCreate}>
      <PlusIcon data-icon="inline-start" aria-hidden="true" />
      {t("partners.actions.create")}
    </Button>
  ) : undefined;

  const filteredActions = (
    <Button type="button" variant="outline" size="sm" onClick={onResetFilters}>
      {t("partners.list.clearFilters")}
    </Button>
  );

  const mainPane = canView ? (
    <>
      <WorkspacePaneTopbar
        showSidebarTrigger
        sidebarTriggerLabel={t("shell.topbar.openSidebar")}
        breadcrumbs={[{ label: t("partners.list.title") }]}
        action={
          canCreate ? (
            <Button type="button" size="sm" onClick={onCreate}>
              <PlusIcon data-icon="inline-start" aria-hidden="true" />
              {t("partners.actions.create")}
            </Button>
          ) : null
        }
      />
      <WorkspacePaneBody>
        <DataTable.Root
          instance={table}
          variant="full"
          className="min-h-full gap-0"
        >
          <PartnersToolbar
            search={search}
            counts={counts}
            onSearchChange={onSearchChange}
          />
          <DataTable.Body className="flex min-h-0 flex-1 flex-col">
            <DataTable.ErrorState
              title={t("partners.list.errorTitle")}
              description={(err) => getErrorDescription(err, t)}
              retryLabel={t("partners.list.retry")}
            />
            <DataTable.EmptyState
              variant="plain"
              icon={Building2Icon}
              isFiltered={isFiltered}
              empty={{
                title: t("partners.list.emptyTitle"),
                description: t("partners.list.emptyDescription"),
                actions: emptyActions,
              }}
              filtered={{
                title: t("partners.list.filteredEmptyTitle"),
                description: t("partners.list.filteredEmptyDescription"),
                actions: filteredActions,
              }}
            />
            <DataTable.Table />
          </DataTable.Body>
          <DataTable.Footer className="hidden px-5 py-3 text-text-3 text-xxs md:flex">
            {t("partners.list.countLabel", { count: counts.all })}
          </DataTable.Footer>
        </DataTable.Root>
      </WorkspacePaneBody>
    </>
  ) : (
    <>
      <WorkspacePaneTopbar
        showSidebarTrigger
        sidebarTriggerLabel={t("shell.topbar.openSidebar")}
        breadcrumbs={[{ label: t("partners.list.title") }]}
      />
      <WorkspacePaneBody>
        <PartnerAccessLimited />
      </WorkspacePaneBody>
    </>
  );

  return (
    <WorkspaceDetailLayout
      mainPane={mainPane}
      detailPane={detailPane}
      detailActive={detailActive}
      sideClassName="w-[36rem] xl:w-[42rem]"
    />
  );
};
