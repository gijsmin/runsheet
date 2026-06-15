import { useMemo } from "react";
import { useAttendeeByDisplayId } from "@/modules/attendees/api/use-attendee-by-display-id";
import { useAttendeesList } from "@/modules/attendees/api/use-attendees-list";
import {
  buildAttendeesListFilter,
  createAttendeesResultSetKey,
  filterDisplayIdRows,
} from "@/modules/attendees/components/attendees-list-page/list-model";
import {
  AttendeesAccessLimited,
  AttendeesListView,
} from "@/modules/attendees/components/attendees-list-view";
import {
  type AttendeeListSearch,
  DEFAULT_ATTENDEE_LIST_SEARCH,
  isAttendeeListFiltered,
} from "@/modules/attendees/lib/attendee-list-search";
import { ALL_GUESTLISTS_SLUG } from "@/modules/attendees/lib/attendee-routes";
import { getAttendeePermissions } from "@/modules/attendees/lib/permissions";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useGuestlists } from "@/modules/guestlists/api/use-guestlists";

/** Where to open an attendee: by display id, scoped to a guestlist slug (the
 *  current list scope by default; an explicit slug after create). */
type OpenAttendeeArgs = { displayId: string; guestlistSlug?: string };

type AttendeesListPageProps = {
  /** Guestlist scope slug from the path: `all` or a guestlist slug. */
  guestlistSlug: string;
  search: AttendeeListSearch;
  onSearchChange: (search: AttendeeListSearch) => void;
  onSelectGuestlist: (slug: string) => void;
  /** Navigate to the dedicated create page (`/attendees/{scope}/new`). */
  onCreate: () => void;
  /** Navigate to an attendee's full detail page. */
  onOpenAttendee: (args: OpenAttendeeArgs) => void;
};

/**
 * Attendees surface container: owns the list hook, guestlist scope resolution,
 * permissions, and route/search → filter mapping; delegates rendering to the
 * prop-driven `AttendeesListView`. The guestlist scope is the `{guestlistSlug}`
 * path segment (resolved to a guestlist id here), not a search param. The
 * canonical event UUID comes from `EventProvider` (never the slug). Creating an
 * attendee is its own dedicated page now, so the list never opens a side slot.
 * Queries pause when the viewer lacks `attendee.view`; the backend stays
 * authoritative (spec 0029 §Permissions).
 */
export const AttendeesListPage = ({
  guestlistSlug,
  search,
  onSearchChange,
  onSelectGuestlist,
  onCreate,
  onOpenAttendee,
}: AttendeesListPageProps) => {
  const { event, isArchived } = useActiveEvent();
  const eventId = event.id;
  const permissions = useMemo(
    () => getAttendeePermissions(event.permissions),
    [event.permissions],
  );
  // Create is read-only on an archived event (spec 0029 §UI Notes); the backend
  // stays authoritative via `assertEventEditable`.
  const canCreate = permissions.canCreate && !isArchived;

  const guestlistsQuery = useGuestlists(eventId, undefined, {
    paused: !permissions.canView,
  });
  // Full active guestlist records resolve the scope slug + back the list header.
  const activeGuestlists = useMemo(
    () =>
      guestlistsQuery.guestlists
        .filter((guestlist) => guestlist.status === "ACTIVE")
        .slice()
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [guestlistsQuery.guestlists],
  );

  // Resolve the `{guestlistSlug}` path scope to a guestlist id for the filter.
  const isAllGuestlists = guestlistSlug === ALL_GUESTLISTS_SLUG;
  const scopedGuestlistId = useMemo(
    () =>
      isAllGuestlists
        ? undefined
        : activeGuestlists.find((guestlist) => guestlist.slug === guestlistSlug)
            ?.id,
    [activeGuestlists, guestlistSlug, isAllGuestlists],
  );
  // A real scope slug not yet resolved (guestlists still loading): pause the
  // list rather than fetch the unscoped result and refetch once it resolves.
  const awaitingGuestlistScope =
    !isAllGuestlists &&
    scopedGuestlistId === undefined &&
    guestlistsQuery.fetching;

  const filter = useMemo(
    () => buildAttendeesListFilter({ scopedGuestlistId, search }),
    [scopedGuestlistId, search],
  );

  // Stable across load-more (filter unchanged), so virtualization keeps scroll,
  // collapsed groups, and measurement; it changes only when filter/search change.
  const resultSetKey = useMemo(
    () => createAttendeesResultSetKey({ eventId, filter }),
    [eventId, filter],
  );

  const displayIdLookup = useAttendeeByDisplayId({
    eventId,
    value: search.search,
    includeAssignedItems: permissions.canViewAssignedItems,
    pause: !permissions.canView,
  });
  const displayIdSearchActive = displayIdLookup.isDisplayId;

  const list = useAttendeesList({
    eventId,
    filter,
    includeAssignedItems: permissions.canViewAssignedItems,
    pause:
      !permissions.canView || displayIdSearchActive || awaitingGuestlistScope,
  });

  const guestlists = useMemo(
    () =>
      activeGuestlists.map((guestlist) => ({
        id: guestlist.id,
        name: guestlist.name,
        slug: guestlist.slug,
      })),
    [activeGuestlists],
  );

  if (!permissions.canView) {
    return <AttendeesAccessLimited />;
  }

  const displayIdRows = filterDisplayIdRows({
    attendee: displayIdLookup.attendee,
    scopedGuestlistId,
    search,
  });
  const rows = displayIdSearchActive ? displayIdRows : list.rows;
  const groupCounts = displayIdSearchActive
    ? displayIdRows.map((attendee) => ({ status: attendee.status, count: 1 }))
    : list.groupCounts;
  const refetchRows = displayIdSearchActive
    ? displayIdLookup.refetch
    : list.refetch;

  return (
    <AttendeesListView
      rows={rows}
      groupCounts={groupCounts}
      totalCount={displayIdSearchActive ? rows.length : list.totalCount}
      isInitialLoading={
        displayIdSearchActive
          ? displayIdLookup.fetching
          : (list.fetching && list.rows.length === 0) || awaitingGuestlistScope
      }
      hasMore={displayIdSearchActive ? false : list.hasNextPage}
      error={displayIdSearchActive ? displayIdLookup.error : list.error}
      search={search}
      isFiltered={isAttendeeListFiltered(search)}
      guestlistSlug={guestlistSlug}
      guestlists={guestlists}
      eventName={event.name}
      selectedDisplayId={null}
      resultSetKey={resultSetKey}
      canCreate={canCreate}
      // Create is its own page now — the list never reveals a side slot.
      detailPane={null}
      detailActive={false}
      onSearchChange={onSearchChange}
      onSelectGuestlist={onSelectGuestlist}
      onResetFilters={() => onSearchChange(DEFAULT_ATTENDEE_LIST_SEARCH)}
      onRefetch={refetchRows}
      onLoadMore={list.loadMore}
      onCreate={onCreate}
      onRowActivate={(row) => onOpenAttendee({ displayId: row.displayId })}
    />
  );
};
