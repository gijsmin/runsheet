import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
import { Skeleton } from "@runsheet/ui/components/ui/skeleton";
import { useMemo } from "react";
import { useAssignedItemMutations } from "@/modules/attendees/api/use-assigned-item-mutations";
import { useAttendeeActivity } from "@/modules/attendees/api/use-attendee-activity";
import { useAttendeeByDisplayId } from "@/modules/attendees/api/use-attendee-by-display-id";
import { useAttendeeDetail } from "@/modules/attendees/api/use-attendee-detail";
import { useAttendeeMutations } from "@/modules/attendees/api/use-attendee-mutations";
import { useAttendeeNoteMutations } from "@/modules/attendees/api/use-attendee-note-mutations";
import { useAttendeesList } from "@/modules/attendees/api/use-attendees-list";
import { useRelatedAttendeeMutations } from "@/modules/attendees/api/use-related-attendee-mutations";
import type { AssignItemEligibleItem } from "@/modules/attendees/components/attendee-assign-item-dialog";
import { AttendeeDetailDrawer } from "@/modules/attendees/components/attendee-detail-drawer";
import type { RelatedCandidate } from "@/modules/attendees/components/attendee-related-section";
import { mapEventDateOptions } from "@/modules/attendees/lib/assigned-item-display";
import { getActiveCustomFields } from "@/modules/attendees/lib/attendee-form-model";
import { isAttendeeAssignableItem } from "@/modules/attendees/lib/eligible-items";
import type { OpenAttendeeDrawerRoute } from "@/modules/attendees/lib/parse-attendee-route";
import { getAttendeePermissions } from "@/modules/attendees/lib/permissions";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useGuestlists } from "@/modules/guestlists/api/use-guestlists";
import { useEventItemsQuery } from "@/modules/items/api/use-event-items-query";

type AttendeeDetailPaneProps = {
  /** Guestlist scope slug from the path; threaded to the in-pane tab links. */
  guestlistSlug: string;
  drawerRoute: OpenAttendeeDrawerRoute;
  onClose: () => void;
  /** Refetch the list + group counts after a mutation changes the attendee. */
  onRefetchList: () => void;
};

/**
 * Detail-pane container (spec 0029 §UI Notes). The route addresses the attendee
 * by rendered display id (`CRW-12`), so this resolves the display id to the
 * attendee record, then loads `useAttendeeDetail` by canonical UUID and resolves
 * the attendee's current-guestlist ACTIVE custom fields via `useGuestlists`
 * (mirroring Task 11). The canonical event UUID comes from `EventProvider`
 * (never the slug). Delegates rendering to the prop-driven `AttendeeDetailDrawer`;
 * close returns to the list (handled by the route).
 */
export const AttendeeDetailPane = ({
  guestlistSlug,
  drawerRoute,
  onClose,
  onRefetchList,
}: AttendeeDetailPaneProps) => {
  const t = useTranslation();
  const { event, workspaceSlug, isArchived } = useActiveEvent();
  const eventId = event.id;
  const permissions = useMemo(
    () => getAttendeePermissions(event.permissions),
    [event.permissions],
  );
  const mutations = useAttendeeMutations(eventId);
  const assignedItemMutations = useAssignedItemMutations();
  const noteMutations = useAttendeeNoteMutations();
  const relatedMutations = useRelatedAttendeeMutations();

  // The route addresses the attendee by display id (`CRW-12`); resolve it to the
  // attendee so the detail query can load by canonical UUID. A display id that
  // does not resolve renders the not-found pane below.
  const resolved = useAttendeeByDisplayId({
    eventId,
    value: drawerRoute.displayId,
    pause: !permissions.canView,
  });
  const attendeeId = resolved.attendee?.id ?? null;

  const detail = useAttendeeDetail({
    attendeeId: attendeeId ?? "",
    includeNotes: permissions.canViewNotes,
    includeRelatedAttendees: permissions.canViewRelated,
    includeAssignedItems: permissions.canViewAssignedItems,
    pause: !permissions.canView || attendeeId === null,
  });

  // Reuse the active-guestlist records (with custom fields) the list also loads;
  // urql dedupes the identical query. The attendee's current guestlist supplies
  // the editable/viewable field set.
  const guestlistsQuery = useGuestlists(eventId, undefined, {
    paused: !permissions.canView,
  });
  const activeGuestlists = useMemo(
    () =>
      guestlistsQuery.guestlists
        .filter((guestlist) => guestlist.status === "ACTIVE")
        .slice()
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [guestlistsQuery.guestlists],
  );
  const guestlistOptions = useMemo(
    () =>
      activeGuestlists.map((guestlist) => ({
        id: guestlist.id,
        name: guestlist.name,
      })),
    [activeGuestlists],
  );

  const attendee = detail.attendee;
  const activeFields = useMemo(() => {
    if (!attendee) return [];
    const guestlist = activeGuestlists.find(
      (entry) => entry.id === attendee.guestlist.id,
    );
    return guestlist ? getActiveCustomFields(guestlist.customFields) : [];
  }, [activeGuestlists, attendee]);

  // Eligible assign-picker items: only fetched when the viewer can assign items.
  // The server stays authoritative on scope/targeting; the ACTIVE +
  // attendee-scope filter only trims the picker for UX.
  const [itemsResult] = useEventItemsQuery({
    workspaceSlug,
    eventSlug: event.slug,
    eventId,
    pause: !permissions.canView || !permissions.canAssignItems,
  });
  const eligibleItems = useMemo<readonly AssignItemEligibleItem[]>(
    () =>
      (itemsResult.data?.eventBySlug?.items ?? [])
        .filter(isAttendeeAssignableItem)
        .map((item) => ({ id: item.id, name: item.name })),
    [itemsResult.data?.eventBySlug?.items],
  );

  // Event dates for the optional assign-picker date scope come from the active
  // event boundary already in context (no extra round trip).
  const eventDates = useMemo(
    () => mapEventDateOptions(event.dates, event.timezone),
    [event.dates, event.timezone],
  );

  // Same-event attendees for the Overview related picker. Paused unless the
  // viewer can manage related links; the section excludes self + already-related.
  const relatedList = useAttendeesList({
    eventId,
    includeAssignedItems: false,
    pause: !permissions.canView || !permissions.canManageRelated,
  });
  const relatedCandidates = useMemo<readonly RelatedCandidate[]>(
    () =>
      relatedList.rows.map((row) => ({
        id: row.id,
        name: row.name,
        displayId: row.displayId,
      })),
    [relatedList.rows],
  );

  // Attendee activity feed for the Activity tab. Paused unless the viewer can
  // view both event and attendee activity, and only while the tab is active.
  const activityFeed = useAttendeeActivity({
    attendeeId: attendeeId ?? "",
    pause:
      !permissions.canViewActivity ||
      attendeeId === null ||
      drawerRoute.tab !== "activity",
  });
  const activity = useMemo(
    () => ({
      rows: activityFeed.rows,
      totalCount: activityFeed.totalCount,
      fetching: activityFeed.fetching,
      loadingMore: activityFeed.loadingMore,
      error: activityFeed.error,
      hasNextPage: activityFeed.hasNextPage,
      loadMore: activityFeed.loadMore,
      refetch: activityFeed.refetch,
    }),
    [
      activityFeed.rows,
      activityFeed.totalCount,
      activityFeed.fetching,
      activityFeed.loadingMore,
      activityFeed.error,
      activityFeed.hasNextPage,
      activityFeed.loadMore,
      activityFeed.refetch,
    ],
  );

  const resolving = resolved.fetching && attendeeId === null;
  if (resolving || (attendeeId !== null && detail.fetching && !attendee)) {
    return (
      <DetailPaneFallback onClose={onClose}>
        <LoadingBody />
      </DetailPaneFallback>
    );
  }

  if (resolved.error || detail.error) {
    return (
      <DetailPaneFallback onClose={onClose}>
        <AlertMessage tone="error" title={t("attendees.detail.errorTitle")}>
          {t("attendees.list.errorDescription")}
        </AlertMessage>
      </DetailPaneFallback>
    );
  }

  if (!attendee) {
    return (
      <DetailPaneFallback onClose={onClose}>
        <AlertMessage
          tone="neutral"
          title={t("attendees.detail.notFoundTitle")}
        >
          {t("attendees.detail.notFoundDescription")}
        </AlertMessage>
      </DetailPaneFallback>
    );
  }

  return (
    <AttendeeDetailDrawer
      workspaceSlug={workspaceSlug}
      eventSlug={event.slug}
      guestlistSlug={guestlistSlug}
      attendee={attendee}
      activeTab={drawerRoute.tab}
      activeFields={activeFields}
      guestlists={guestlistOptions}
      permissions={permissions}
      isArchived={isArchived}
      timezone={event.timezone}
      eligibleItems={eligibleItems}
      eventDates={eventDates}
      relatedCandidates={relatedCandidates}
      activity={activity}
      mutations={mutations}
      assignedItemMutations={assignedItemMutations}
      noteMutations={noteMutations}
      relatedMutations={relatedMutations}
      onClose={onClose}
      onChanged={() => {
        detail.refetch();
        onRefetchList();
        if (drawerRoute.tab === "activity") activityFeed.refetch();
      }}
    />
  );
};

/** Shared topbar + scrollable body wrapper for the loading/error/not-found pane. */
const DetailPaneFallback = ({
  children,
  onClose,
}: {
  children: React.ReactNode;
  onClose: () => void;
}) => {
  const t = useTranslation();
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <WorkspacePaneTopbar
        title={t("attendees.detail.title")}
        onClose={onClose}
        closeLabel={t("attendees.detail.close")}
      />
      <WorkspacePaneBody className="p-5">{children}</WorkspacePaneBody>
    </div>
  );
};

const LoadingBody = () => {
  const t = useTranslation();
  return (
    <div
      className="space-y-3"
      role="status"
      aria-label={t("attendees.detail.loading")}
    >
      <Skeleton className="h-6 w-2/3" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
};
