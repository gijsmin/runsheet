import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import { useEffect, useMemo, useState } from "react";
import { useAttendeeByDisplayId } from "@/modules/attendees/api/use-attendee-by-display-id";
import { useAttendeesList } from "@/modules/attendees/api/use-attendees-list";
import type { AttendeeCreatePaneDraft } from "@/modules/attendees/components/attendee-create-pane/attendee-create-pane";
import { AttendeeCreatePaneContainer } from "@/modules/attendees/components/attendee-create-pane-container";
import { renderAttendeeDetailPane } from "@/modules/attendees/components/attendees-list-page/detail-pane-slot";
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
  const t = useTranslation();
  const { event, isArchived } = useActiveEvent();
  const eventId = event.id;
  const permissions = useMemo(
    () => getAttendeePermissions(event.permissions),
    [event.permissions],
  );
  // Create is route-driven: the `new` detail segment opens the create pane.
  const createActive = drawer.drawerRoute.kind === "create";
  // Live draft reported by the open create pane (drives the list draft row +
  // the unsaved-change guard on row activation).
  const [createDraft, setCreateDraft] =
    useState<AttendeeCreatePaneDraft | null>(null);
  // Display id the viewer tried to open while an unsaved create draft is open;
  // confirming discards the draft and navigates.
  const [pendingActivate, setPendingActivate] = useState<string | null>(null);
  // Drop the stale draft once the create route closes.
  useEffect(() => {
    if (!createActive) setCreateDraft(null);
  }, [createActive]);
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

  const filter = useMemo(
    () => buildAttendeesListFilter({ scopedGuestlistId, search }),
    [scopedGuestlistId, search],
  );

  // The result-set key is stable across load-more (the filter is unchanged) and
  // drawer open/close (drawer state is not in this key), so virtualization keeps
  // scroll, collapsed groups, and measurement; it changes only when the filter
  // or search actually changes.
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

  const selectedDisplayId = getAttendeeDrawerDisplayId(drawer.drawerRoute);
  // The create pane (`create`) and a detail drawer (`attendee`) share the side
  // slot; both reveal it, so any non-list route is "detail active".
  const detailActive = drawer.drawerRoute.kind !== "list";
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

  const detailPane = createActive ? (
    <AttendeeCreatePaneContainer
      defaultGuestlistId={scopedGuestlistId ?? null}
      onClose={drawer.onClose}
      onCreated={(attendee) =>
        drawer.onOpenAttendee({
          displayId: attendee.displayId,
          guestlistSlug: attendee.guestlist.slug,
        })
      }
      onDraftChange={setCreateDraft}
    />
  ) : (
    renderAttendeeDetailPane({
      guestlistSlug,
      drawerRoute: drawer.drawerRoute,
      onClose: drawer.onClose,
      onRefetchList: refetchRows,
    })
  );

  const draftRow =
    createActive && createDraft
      ? {
          name: createDraft.name,
          guestlistName:
            guestlists.find((entry) => entry.id === createDraft.guestlistId)
              ?.name ?? "",
        }
      : null;

  // Activating a row while an unsaved create draft is open confirms first;
  // otherwise it navigates straight to the attendee (leaving the create route).
  const activateRow = (displayId: string) => {
    if (createActive && createDraft?.hasMeaningfulInput) {
      setPendingActivate(displayId);
      return;
    }
    drawer.onOpenAttendee({ displayId });
  };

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
        detailPane={detailPane}
        detailActive={detailActive}
        draft={draftRow}
        onSearchChange={onSearchChange}
        onSelectGuestlist={onSelectGuestlist}
        onResetFilters={() => onSearchChange(DEFAULT_ATTENDEE_LIST_SEARCH)}
        onRefetch={refetchRows}
        onLoadMore={list.loadMore}
        onCreate={onCreate}
        onRowActivate={(row) => activateRow(row.displayId)}
      />
      <Dialog
        open={pendingActivate !== null}
        onOpenChange={(next) => {
          if (!next) setPendingActivate(null);
        }}
      >
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>{t("attendees.create.unsavedTitle")}</DialogTitle>
            <DialogDescription>
              {t("attendees.create.unsavedDescription")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose
              render={<Button type="button" variant="outline" size="sm" />}
            >
              {t("attendees.create.unsavedCancel")}
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => {
                const target = pendingActivate;
                setPendingActivate(null);
                if (target) drawer.onOpenAttendee({ displayId: target });
              }}
            >
              {t("attendees.create.unsavedConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
