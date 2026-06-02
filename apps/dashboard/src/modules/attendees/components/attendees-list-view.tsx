import { useTranslation } from "@runsheet/i18n";
import { StatusCircle } from "@runsheet/ui/components/data-display/status-circle";
import {
  WORKSPACE_DESKTOP_QUERY,
  WorkspaceMain,
  WorkspacePaneBody,
  WorkspaceRoot,
} from "@runsheet/ui/components/layout/workspace";
// WorkspaceRoot/Main/PaneBody back the access-limited surface below.
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DataTable,
  type DataTableGroupHeaderContext,
  type DataTableGroupMeta,
  useDataTable,
} from "@runsheet/ui/data-table";
import { useMediaQuery } from "@runsheet/ui/hooks/use-media-query";
import { cn } from "@runsheet/ui/lib/utils";
import { ChevronRightIcon, PlusIcon } from "lucide-react";
import { type ReactNode, useMemo, useRef } from "react";
import { WorkspaceDetailLayout } from "@/components/layout/workspace-detail-layout";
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
import { AttendeesToolbar } from "@/modules/attendees/components/attendees-toolbar";
import type { AttendeeListSearch } from "@/modules/attendees/lib/attendee-list-search";
import { getAttendeeStatusCircleStatus } from "@/modules/attendees/lib/attendee-status-presentation";
import {
  buildAttendeeGroupMeta,
  buildAttendeeRowState,
  getAttendeesVisibleCount,
  getSelectedGuestlistLabel,
} from "@/modules/attendees/lib/attendees-list-view-model";
import {
  ATTENDEE_ROW_FOCUS_ATTR,
  useAttendeeRowFocusReturn,
} from "@/modules/attendees/lib/drawer-focus";
import {
  ATTENDEE_STATUS_GROUP_ORDER,
  type AttendeeStatusGroup,
} from "@/modules/attendees/lib/status-groups";

type GuestlistOption = { id: string; name: string; slug: string };

export type AttendeesListViewProps = {
  rows: readonly AttendeeListRow[];
  groupCounts: readonly AttendeeGroupCount[];
  totalCount: number | null;
  isInitialLoading: boolean;
  hasMore: boolean;
  error: unknown;
  search: AttendeeListSearch;
  isFiltered: boolean;
  /** Guestlist scope slug from the path: `all` or a guestlist slug. */
  guestlistSlug: string;
  guestlists: readonly GuestlistOption[];
  eventName: string;
  /** Display id of the open attendee (drives row selection), or null. */
  selectedDisplayId: string | null;
  /** Stable across load-more + drawer; changes only when the result set changes. */
  resultSetKey: string;
  canCreate: boolean;
  detailPane: ReactNode;
  detailActive: boolean;
  onSearchChange: (search: AttendeeListSearch) => void;
  onSelectGuestlist: (slug: string) => void;
  onResetFilters: () => void;
  onRefetch: () => void;
  onLoadMore: () => void;
  onCreate: () => void;
  onRowActivate: (row: AttendeeListRow) => void;
};

/**
 * Presentational attendee list surface. Fully prop-driven (no fetching, no
 * router) so it is story-able. Supplies the generic DataTable with config only
 * (spec 0029 §UI Notes): status grouping in the fixed order, server facet counts
 * per section, the 36px status-first row renderer, and virtualization wired to
 * the container's paginated load-more. The matching `AttendeesListPage` owns the
 * hooks, permissions, and route/search state.
 */
export const AttendeesListView = ({
  rows,
  groupCounts,
  totalCount,
  isInitialLoading,
  hasMore,
  error,
  search,
  isFiltered,
  guestlistSlug,
  guestlists,
  eventName,
  selectedDisplayId,
  resultSetKey,
  canCreate,
  detailPane,
  detailActive,
  onSearchChange,
  onSelectGuestlist,
  onResetFilters,
  onRefetch,
  onLoadMore,
  onCreate,
  onRowActivate,
}: AttendeesListViewProps) => {
  const t = useTranslation();
  const isDesktop = useMediaQuery(WORKSPACE_DESKTOP_QUERY);
  // The narrow 440px queue (detail open on desktop) drops the display ID.
  const columns = useAttendeesTableColumns(detailActive && isDesktop);
  const statusLabel = useAttendeeStatusLabel();
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const selectedGuestlistLabel = getSelectedGuestlistLabel({
    guestlistSlug,
    guestlists,
    allGuestlistsLabel: t("attendees.filters.allGuestlists"),
  });
  const currentCount = getAttendeesVisibleCount({
    totalCount,
    rowCount: rows.length,
  });

  // Return focus to the triggering row when the detail pane closes; the pane
  // takes focus on open and traps Tab navigation while open.
  useAttendeeRowFocusReturn({
    detailActive,
    activeDisplayId: selectedDisplayId,
  });

  const getGroupMeta = useMemo(() => {
    return (groupKey: string): DataTableGroupMeta => {
      const status = groupKey as AttendeeStatusGroup;
      const meta = buildAttendeeGroupMeta(groupCounts, status);
      return {
        count: meta.count,
        tone: meta.tone,
        icon: <StatusCircle status={meta.circleStatus} />,
      };
    };
  }, [groupCounts]);

  const table = useDataTable<AttendeeListRow>({
    name: t("attendees.list.tableLabel"),
    rows,
    columns,
    totalCount,
    isInitialLoading,
    error,
    refetch: onRefetch,
    getRowId: getAttendeeListRowId,
    // `min-w-0` overrides the generic row's `min-w-max` (= max-content) so the
    // one-cell operational row shrinks to the pane instead of forcing overflow.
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
        // Lets the drawer return focus to the triggering row on close (a11y).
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
      groupOrder: ATTENDEE_STATUS_GROUP_ORDER,
      getGroupLabel: (groupKey) => statusLabel(groupKey as AttendeeStatusGroup),
      getGroupMeta,
      renderGroupHeader: (context) => (
        <AttendeeStatusGroupHeader
          context={context}
          canCreate={canCreate}
          onCreate={onCreate}
        />
      ),
      // Facet counts: render every configured status section, even with no
      // loaded rows, so a status with a count but no fetched rows still shows.
      showEmptyGroups: true,
    },
  });

  const emptyActions = (
    <Button type="button" variant="outline" onClick={onResetFilters}>
      {t("attendees.list.resetFilters")}
    </Button>
  );

  const mainPane = (
    <>
      <WorkspacePaneTopbar
        showSidebarTrigger
        sidebarTriggerLabel={t("shell.topbar.openSidebar")}
        title={
          <AttendeeListBreadcrumb
            eventName={eventName}
            sectionLabel={t("attendees.list.title")}
            selectedLabel={selectedGuestlistLabel}
            count={currentCount}
            compact={detailActive}
          />
        }
      />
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
        {/* Externally-owned scroll container for virtualization; the
            virtualizer measures only the visible window inside it. `min-w-0`
            clamps it to the pane so a row can never widen the surface past the
            viewport (the generic grid scrolls vertically only here). */}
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
                actions: emptyActions,
              }}
              className="m-4"
            />
            <DataTable.Table />
          </DataTable.Body>
        </div>
        <DataTable.Footer className="hidden border-border-1 border-t px-5 py-2 text-text-3 text-xxs md:flex">
          {t("attendees.list.showingCount", {
            shown: rows.length,
            total: totalCount ?? rows.length,
          })}
        </DataTable.Footer>
      </DataTable.Root>
    </>
  );

  // Design A02 master-detail: a list "queue" + a dominant detail aside. Uses the
  // shared `WorkspaceDetailLayout` (flex-1 list + fixed-width revealing side) so
  // the detail opens/closes with the same width+opacity reveal as members,
  // guestlists, and items. The side width matches the design's detail pane
  // (~712px), which yields the design's ~440px list at the 1440 design width.
  return (
    <WorkspaceDetailLayout
      mainPane={mainPane}
      detailPane={detailPane}
      detailActive={detailActive}
      sideClassName="w-[44.5rem] 2xl:w-[48rem]"
    />
  );
};

/**
 * List-pane breadcrumb (design A02 `.ptop`): `Attendees › {guestlist} {count}`
 * with chevron separators and a plain muted count. The event name is only shown
 * in the wide standalone list (`screens/list`); it is dropped once the detail
 * pane opens and the list narrows to the 440px queue (`screens/detail`).
 */
const AttendeeListBreadcrumb = ({
  eventName,
  sectionLabel,
  selectedLabel,
  count,
  compact,
}: {
  eventName: string;
  sectionLabel: string;
  selectedLabel: string;
  count: number;
  compact: boolean;
}) => (
  <nav
    aria-label={sectionLabel}
    className="flex min-w-0 items-center gap-1 text-[13px]"
  >
    {compact ? null : (
      <>
        <span className="min-w-0 max-w-44 shrink truncate text-text-3">
          {eventName}
        </span>
        <ChevronRightIcon
          aria-hidden="true"
          className="size-3.5 shrink-0 text-text-4"
        />
      </>
    )}
    <span className="shrink-0 text-text-2">{sectionLabel}</span>
    <ChevronRightIcon
      aria-hidden="true"
      className="size-3.5 shrink-0 text-text-4"
    />
    <span className="min-w-0 truncate font-medium text-foreground">
      {selectedLabel}
    </span>
    <span className="ml-0.5 shrink-0 text-text-3 tabular-nums">{count}</span>
  </nav>
);

/** Pre-shipped status-tint helpers (`packages/ui` v2.5 §4): light status-family
 *  background on the group card. */
const STATUS_GROUP_HEADER_CLASS: Record<AttendeeStatusGroup, string> = {
  PENDING: "group-head pending",
  APPROVED: "group-head approved",
  DECLINED: "group-head declined",
};

const AttendeeStatusGroupHeader = ({
  context,
  canCreate,
  onCreate,
}: {
  context: DataTableGroupHeaderContext;
  canCreate: boolean;
  onCreate: () => void;
}) => {
  const t = useTranslation();
  const status = context.groupKey as AttendeeStatusGroup;
  const label =
    typeof context.label === "string" ? context.label : String(context.label);
  const count = context.meta.count ?? 0;

  return (
    <div
      data-slot="attendee-status-group-header"
      data-status={status}
      className={cn(
        "mx-3 my-1 flex h-[34px] min-w-0 items-center rounded-lg pr-2",
        STATUS_GROUP_HEADER_CLASS[status],
      )}
    >
      <button
        type="button"
        aria-expanded={context.collapsible ? context.isExpanded : undefined}
        aria-label={t("attendees.list.groupToggle", { label, count })}
        className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-lg pl-2.5 text-left text-sm outline-none transition-colors hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-brand-soft"
        onClick={context.toggle}
      >
        <ChevronRightIcon
          aria-hidden="true"
          className={cn(
            "size-3.5 shrink-0 text-text-3 transition-transform",
            context.isExpanded && "rotate-90",
          )}
        />
        <StatusCircle
          status={getAttendeeStatusCircleStatus(status)}
          title={label}
          className="shrink-0"
        />
        <span className="min-w-0 truncate font-medium text-[13px] text-foreground">
          {label}
        </span>
        <span className="shrink-0 text-text-3 tabular-nums">· {count}</span>
      </button>
      {canCreate ? (
        <button
          type="button"
          aria-label={t("attendees.actions.newAttendee")}
          className="grid size-[22px] shrink-0 place-items-center rounded-md text-text-3 outline-none transition-colors hover:bg-black/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-brand-soft"
          onClick={onCreate}
        >
          <PlusIcon aria-hidden="true" className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
};

/**
 * Access-limited surface shown when the viewer lacks `attendee.view` (spec 0029
 * §Permissions / §UI Notes): a labeled message instead of an empty list, while
 * the container pauses queries. Backend authorization remains the source of
 * truth; this is convenience only. Presentational so it is story-able.
 */
export const AttendeesAccessLimited = () => {
  const t = useTranslation();
  return (
    <WorkspaceRoot>
      <WorkspaceMain pane="main" className="flex-1">
        <WorkspacePaneTopbar
          showSidebarTrigger
          sidebarTriggerLabel={t("shell.topbar.openSidebar")}
          breadcrumbs={[{ label: t("attendees.list.title") }]}
        />
        <WorkspacePaneBody className="grid place-items-center p-8">
          <div className="max-w-md text-center">
            <h1 className="font-semibold text-foreground text-xl">
              {t("attendees.accessLimited.title")}
            </h1>
            <p className="mt-2 text-sm text-text-2">
              {t("attendees.accessLimited.description")}
            </p>
          </div>
        </WorkspacePaneBody>
      </WorkspaceMain>
    </WorkspaceRoot>
  );
};
