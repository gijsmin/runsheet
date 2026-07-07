import { useTranslation } from "@runsheet/i18n";
import { StatusCircle } from "@runsheet/ui/components/data-display/status-circle";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DataTable,
  type DataTableGroupMeta,
  useDataTable,
} from "@runsheet/ui/data-table";
import { cn } from "@runsheet/ui/lib/utils";
import { type RefObject, useMemo } from "react";
import { DataTableCountFooter } from "@/components/tables/data-table-count-footer";
import type {
  AttendeeGroupCount,
  AttendeeListRow,
} from "@/modules/attendees/api/use-attendees-list";
import {
  getAttendeeListRowId,
  getAttendeesErrorDescription,
  useAttendeeStatusLabel,
  useAttendeesTableColumns,
} from "@/modules/attendees/components/attendees-list-table";
import { AttendeeStatusGroupHeader } from "@/modules/attendees/components/attendees-list-view/attendee-status-group-header";
import { AttendeesToolbar } from "@/modules/attendees/components/attendees-toolbar";
import type { AttendeeListSearch } from "@/modules/attendees/lib/attendee-list-search";
import {
  buildAttendeeGroupMeta,
  buildAttendeeRowState,
} from "@/modules/attendees/lib/attendees-list-view-model";
import { ATTENDEE_ROW_FOCUS_ATTR } from "@/modules/attendees/lib/drawer-focus";
import {
  ATTENDEE_STATUS_GROUP_ORDER,
  isRenderedStatus,
} from "@/modules/attendees/lib/status-groups";

type GuestlistOption = { id: string; name: string; slug: string };

export const AttendeesTableSurface = ({
  canCreate,
  columnsCompact,
  error,
  groupCounts,
  guestlistSlug,
  guestlists,
  hasMore,
  isFiltered,
  isInitialLoading,
  resultSetKey,
  rows,
  scrollContainerRef,
  search,
  selectedDisplayId,
  totalCount,
  onCreate,
  onLoadMore,
  onRefetch,
  onResetFilters,
  onRowActivate,
  onSearchChange,
  onSelectGuestlist,
}: {
  canCreate: boolean;
  columnsCompact: boolean;
  error: unknown;
  groupCounts: readonly AttendeeGroupCount[];
  guestlistSlug: string;
  guestlists: readonly GuestlistOption[];
  hasMore: boolean;
  isFiltered: boolean;
  isInitialLoading: boolean;
  resultSetKey: string;
  rows: readonly AttendeeListRow[];
  scrollContainerRef: RefObject<HTMLDivElement | null>;
  search: AttendeeListSearch;
  selectedDisplayId: string | null;
  totalCount: number | null;
  onCreate: () => void;
  onLoadMore: () => void;
  onRefetch: () => void;
  onResetFilters: () => void;
  onRowActivate: (row: AttendeeListRow) => void;
  onSearchChange: (search: AttendeeListSearch) => void;
  onSelectGuestlist: (slug: string) => void;
}) => {
  const t = useTranslation();
  const columns = useAttendeesTableColumns(columnsCompact);
  const statusLabel = useAttendeeStatusLabel();

  const getGroupMeta = useMemo(() => {
    return (groupKey: string): DataTableGroupMeta => {
      const status = isRenderedStatus(groupKey) ? groupKey : "PENDING";
      const meta = buildAttendeeGroupMeta(groupCounts, status);
      return {
        count: meta.count,
        tone: meta.tone,
        icon: <StatusCircle status={meta.circleStatus} />,
      };
    };
  }, [groupCounts]);

  // Under an active status filter, only that status group is meaningful — the
  // server facet counts exclude the status dimension, so sibling groups would
  // otherwise show contradictory unfiltered counts. When the result set is
  // empty, the empty-state card should stand alone, not beside empty accordions.
  const visibleGroupOrder = useMemo(
    () =>
      search.status === "all"
        ? ATTENDEE_STATUS_GROUP_ORDER
        : ATTENDEE_STATUS_GROUP_ORDER.filter(
            (status) => status === search.status,
          ),
    [search.status],
  );

  const table = useDataTable<AttendeeListRow>({
    name: t("attendees.list.tableLabel"),
    rows,
    columns,
    totalCount,
    isInitialLoading,
    error,
    refetch: onRefetch,
    getRowId: getAttendeeListRowId,
    rowClassName:
      "h-10 min-h-10 min-w-0 items-center border-border-1 px-3 py-0 text-xs sm:px-4",
    headerClassName: "min-w-0",
    showHeader: false,
    getRowProps: (row) => {
      const rowState = buildAttendeeRowState({
        row,
        selectedDisplayId,
        openLabel: t("attendees.list.openAttendee", {
          displayId: row.displayId,
          name: row.name,
        }),
      });
      return {
        as: "button",
        type: "button",
        [ATTENDEE_ROW_FOCUS_ATTR]: rowState.focusAttributeValue,
        "aria-current": rowState.ariaCurrent,
        "aria-label": rowState.ariaLabel,
        onClick: () => onRowActivate(row),
        className: cn(
          "relative w-full cursor-pointer text-left",
          rowState.selected && "bg-brand-soft/60 dark:bg-brand-soft/40",
        ),
      };
    },
    virtualization: {
      enabled: true,
      estimateRowHeight: 40,
      estimateGroupHeaderHeight: 38,
      overscan: 12,
      scrollContainerRef,
      resultSetKey,
      hasMore,
      onApproachingEnd: onLoadMore,
    },
    grouping: {
      enabled: true,
      collapsible: true,
      getGroupKey: (row) => row.status,
      groupOrder: visibleGroupOrder,
      getGroupLabel: (groupKey) =>
        statusLabel(isRenderedStatus(groupKey) ? groupKey : "PENDING"),
      getGroupMeta,
      renderGroupHeader: (context) => (
        <AttendeeStatusGroupHeader
          context={context}
          canCreate={canCreate}
          onCreate={onCreate}
        />
      ),
      showEmptyGroups: rows.length > 0,
    },
  });

  return (
    <DataTable.Root
      instance={table}
      variant="full"
      className="min-h-0 flex-1 gap-0"
    >
      <AttendeesToolbar
        search={search}
        guestlistSlug={guestlistSlug}
        guestlists={guestlists}
        visibleCount={rows.length}
        totalCount={totalCount}
        canCreate={canCreate}
        onSearchChange={onSearchChange}
        onSelectGuestlist={onSelectGuestlist}
        onCreate={onCreate}
      />
      <div
        ref={scrollContainerRef}
        className="min-h-0 min-w-0 flex-1 overflow-y-auto"
      >
        <DataTable.Body>
          <DataTable.ErrorState
            title={t("attendees.list.errorTitle")}
            description={(err) => getAttendeesErrorDescription(err, t)}
            retryLabel={t("attendees.list.retry")}
            className="m-4"
          />
          <DataTable.EmptyState
            isFiltered={isFiltered}
            empty={{
              title: t("attendees.list.emptyTitle"),
              description: t("attendees.list.emptyDescription"),
              actions: canCreate ? (
                <Button type="button" onClick={onCreate}>
                  {t("attendees.actions.newAttendee")}
                </Button>
              ) : undefined,
            }}
            filtered={{
              title: t("attendees.list.noResultsTitle"),
              description: t("attendees.list.noResultsDescription"),
              actions: (
                <Button
                  type="button"
                  variant="outline"
                  onClick={onResetFilters}
                >
                  {t("attendees.list.resetFilters")}
                </Button>
              ),
            }}
            className="m-4"
          />
          <DataTable.Table />
        </DataTable.Body>
      </div>
      <DataTableCountFooter
        className="hidden border-border-1 border-t px-5 py-2 text-text-3 text-xxs md:flex"
        summary={t("attendees.list.showingCount", {
          shown: rows.length,
          total: totalCount ?? rows.length,
        })}
      />
    </DataTable.Root>
  );
};
