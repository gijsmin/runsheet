import { type ReactNode, useMemo, useState } from "react";
import { useAttendeeByDisplayId } from "@/modules/attendees/api/use-attendee-by-display-id";
import { useAttendeeMutations } from "@/modules/attendees/api/use-attendee-mutations";
import {
  type AttendeesListFilter,
  useAttendeesList,
} from "@/modules/attendees/api/use-attendees-list";
import { AttendeeCreateForm } from "@/modules/attendees/components/attendee-create-form";
import { AttendeeDetailPane } from "@/modules/attendees/components/attendee-detail-pane";
import {
  AttendeesAccessLimited,
  AttendeesListView,
} from "@/modules/attendees/components/attendees-list-view";
import {
  type AttendeeListSearch,
  DEFAULT_ATTENDEE_LIST_SEARCH,
  isAttendeeListFiltered,
} from "@/modules/attendees/lib/attendee-list-search";
import {
  ALL_GUESTLISTS_SLUG,
  type AttendeeDrawerRoute,
  getAttendeeDrawerDisplayId,
} from "@/modules/attendees/lib/parse-attendee-route";
import { getAttendeePermissions } from "@/modules/attendees/lib/permissions";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useGuestlists } from "@/modules/guestlists/api/use-guestlists";

/** Where to open an attendee: by display id, scoped to a guestlist slug (the
 *  current list scope by default; an explicit slug after create). */
type OpenAttendeeArgs = { displayId: string; guestlistSlug?: string };

type AttendeesDrawerProps = {
  drawerRoute: AttendeeDrawerRoute;
  onOpenAttendee: (args: OpenAttendeeArgs) => void;
  onClose: () => void;
};

type AttendeesListPageProps = {
  /** Guestlist scope slug from the path: `all` or a guestlist slug. */
  guestlistSlug: string;
  search: AttendeeListSearch;
  onSearchChange: (search: AttendeeListSearch) => void;
  onSelectGuestlist: (slug: string) => void;
  onCreate: () => void;
  drawer: AttendeesDrawerProps;
};

/**
 * Attendees surface container: owns the list hook, guestlist scope resolution,
 * permissions, and route/search → filter mapping; delegates rendering to the
 * prop-driven `AttendeesListView`. The guestlist scope is the `{guestlistSlug}`
 * path segment (resolved to a guestlist id here), not a search param. The
 * canonical event UUID comes from `EventProvider` (never the slug). Queries
 * pause when the viewer lacks `attendee.view`; the backend stays authoritative
 * (spec 0029 §Permissions).
 */
export const AttendeesListPage = ({
  guestlistSlug,
  search,
  onSearchChange,
  onSelectGuestlist,
  onCreate,
  drawer,
}: AttendeesListPageProps) => {
  const { event, isArchived } = useActiveEvent();
  const eventId = event.id;
  const permissions = useMemo(
    () => getAttendeePermissions(event.permissions),
    [event.permissions],
  );
  const mutations = useAttendeeMutations(eventId);
  const [createOpen, setCreateOpen] = useState(false);
  // Create is read-only on an archived event (spec 0029 §UI Notes); the backend
  // stays authoritative via `assertEventEditable`.
  const canCreate = permissions.canCreate && !isArchived;

  const guestlistsQuery = useGuestlists(eventId, undefined, {
    paused: !permissions.canView,
  });
  // Full active guestlist records (with custom fields) back the create form's
  // guestlist select + per-guestlist field editor, and resolve the scope slug.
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

  const filter = useMemo<AttendeesListFilter>(() => {
    const trimmed = search.search.trim();
    return {
      ...(scopedGuestlistId ? { guestlistId: scopedGuestlistId } : {}),
      ...(search.status === "all" ? {} : { status: search.status }),
      ...(trimmed.length === 0 ? {} : { search: trimmed }),
    };
  }, [scopedGuestlistId, search.search, search.status]);

  // The result-set key is stable across load-more (the filter is unchanged) and
  // drawer open/close (drawer state is not in this key), so virtualization keeps
  // scroll, collapsed groups, and measurement; it changes only when the filter
  // or search actually changes.
  const resultSetKey = useMemo(
    () => JSON.stringify({ eventId, filter }),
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

  const selectedDisplayId = getAttendeeDrawerDisplayId(drawer.drawerRoute);
  const detailActive = drawer.drawerRoute.kind !== "list";
  const displayIdRows = displayIdLookup.attendee
    ? [displayIdLookup.attendee].filter((attendee) => {
        if (search.status !== "all" && attendee.status !== search.status) {
          return false;
        }
        if (
          scopedGuestlistId !== undefined &&
          attendee.guestlist.id !== scopedGuestlistId
        ) {
          return false;
        }
        return true;
      })
    : [];
  const rows = displayIdSearchActive ? displayIdRows : list.rows;
  const groupCounts = displayIdSearchActive
    ? displayIdRows.map((attendee) => ({ status: attendee.status, count: 1 }))
    : list.groupCounts;
  const refetchRows = displayIdSearchActive
    ? displayIdLookup.refetch
    : list.refetch;

  return (
    <>
      <AttendeesListView
        rows={rows}
        groupCounts={groupCounts}
        totalCount={displayIdSearchActive ? rows.length : list.totalCount}
        isInitialLoading={
          displayIdSearchActive
            ? displayIdLookup.fetching
            : (list.fetching && list.rows.length === 0) ||
              awaitingGuestlistScope
        }
        hasMore={displayIdSearchActive ? false : list.hasNextPage}
        error={displayIdSearchActive ? displayIdLookup.error : list.error}
        search={search}
        isFiltered={isAttendeeListFiltered(search)}
        guestlistSlug={guestlistSlug}
        guestlists={guestlists}
        eventName={event.name}
        selectedDisplayId={selectedDisplayId}
        resultSetKey={resultSetKey}
        canCreate={canCreate}
        detailPane={renderDetailPane(
          guestlistSlug,
          drawer.drawerRoute,
          drawer.onClose,
          refetchRows,
        )}
        detailActive={detailActive}
        onSearchChange={onSearchChange}
        onSelectGuestlist={onSelectGuestlist}
        onResetFilters={() => onSearchChange(DEFAULT_ATTENDEE_LIST_SEARCH)}
        onRefetch={refetchRows}
        onLoadMore={list.loadMore}
        onCreate={() => {
          onCreate();
          setCreateOpen(true);
        }}
        onRowActivate={(row) =>
          drawer.onOpenAttendee({ displayId: row.displayId })
        }
      />
      <AttendeeCreateForm
        open={createOpen}
        guestlists={activeGuestlists}
        createAttendee={mutations.createAttendee}
        onClose={() => setCreateOpen(false)}
        onCreated={(attendee) =>
          drawer.onOpenAttendee({
            displayId: attendee.displayId,
            guestlistSlug: attendee.guestlist.slug,
          })
        }
      />
    </>
  );
};

/**
 * Renders the real attendee detail pane for an open drawer route (spec 0029
 * §UI Notes). The `AttendeeDetailPane` container resolves the display id to the
 * attendee, owns the detail hook, the current-guestlist field resolution,
 * permissions, and tab routing; close returns to the list (keeping the current
 * guestlist scope) and a mutation refetches the list + group counts. The scope
 * slug is threaded so the in-pane tab links stay on the same list scope.
 */
const renderDetailPane = (
  guestlistSlug: string,
  drawerRoute: AttendeeDrawerRoute,
  onClose: () => void,
  onRefetchList: () => void,
): ReactNode => {
  if (drawerRoute.kind === "list") return null;
  return (
    <AttendeeDetailPane
      guestlistSlug={guestlistSlug}
      drawerRoute={drawerRoute}
      onClose={onClose}
      onRefetchList={onRefetchList}
    />
  );
};
