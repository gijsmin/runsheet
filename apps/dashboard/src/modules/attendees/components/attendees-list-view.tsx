import { useTranslation } from "@runsheet/i18n";
import { WORKSPACE_DESKTOP_QUERY } from "@runsheet/ui/components/layout/workspace";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
import { useMediaQuery } from "@runsheet/ui/hooks/use-media-query";
import { type ReactNode, useRef } from "react";
import { WorkspaceDetailLayout } from "@/components/layout/workspace-detail-layout";
import type {
  AttendeeGroupCount,
  AttendeeListRow,
} from "@/modules/attendees/api/use-attendees-list";
import { AttendeeListBreadcrumb } from "@/modules/attendees/components/attendees-list-view/attendee-list-breadcrumb";
import { AttendeesTableSurface } from "@/modules/attendees/components/attendees-list-view/attendees-table-surface";

export { AttendeesAccessLimited } from "@/modules/attendees/components/attendees-list-view/attendees-access-limited";

import type { AttendeeListSearch } from "@/modules/attendees/lib/attendee-list-search";
import {
  getAttendeesVisibleCount,
  getSelectedGuestlistLabel,
} from "@/modules/attendees/lib/attendees-list-view-model";
import { useAttendeeRowFocusReturn } from "@/modules/attendees/lib/drawer-focus";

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
  /** Temporary draft row pinned at the top of the list while creating. */
  draft?: { name: string; guestlistName: string } | null | undefined;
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
  draft,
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
      <AttendeesTableSurface
        canCreate={canCreate}
        columnsCompact={detailActive && isDesktop}
        draft={draft}
        error={error}
        groupCounts={groupCounts}
        guestlistSlug={guestlistSlug}
        guestlists={guestlists}
        hasMore={hasMore}
        isFiltered={isFiltered}
        isInitialLoading={isInitialLoading}
        resultSetKey={resultSetKey}
        rows={rows}
        scrollContainerRef={scrollContainerRef}
        search={search}
        selectedDisplayId={selectedDisplayId}
        totalCount={totalCount}
        onCreate={onCreate}
        onLoadMore={onLoadMore}
        onRefetch={onRefetch}
        onResetFilters={onResetFilters}
        onRowActivate={onRowActivate}
        onSearchChange={onSearchChange}
        onSelectGuestlist={onSelectGuestlist}
      />
    </>
  );

  // Design A02 master-detail: a list "queue" + a dominant detail aside. Uses the
  // shared `WorkspaceDetailLayout` (flex-1 list + fixed-width revealing side) so
  // the detail opens/closes with the same width+opacity reveal as members,
  // guestlists, and items. The pane only reveals at ≥1280px; its width scales up
  // with the viewport (≈544 → 672 → 768px) so narrower desktops keep a usable
  // list instead of a dominant pane, reaching the design's ~712px around 1440.
  return (
    <WorkspaceDetailLayout
      mainPane={mainPane}
      detailPane={detailPane}
      detailActive={detailActive}
      sideClassName="w-[34rem] min-[1440px]:w-[44.5rem] 2xl:w-[48rem]"
    />
  );
};
