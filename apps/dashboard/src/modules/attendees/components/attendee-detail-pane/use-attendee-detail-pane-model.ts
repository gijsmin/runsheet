import { useMemo } from "react";
import { useAssignedItemMutations } from "@/modules/attendees/api/use-assigned-item-mutations";
import { useAttendeeActivity } from "@/modules/attendees/api/use-attendee-activity";
import { useAttendeeByDisplayId } from "@/modules/attendees/api/use-attendee-by-display-id";
import { useAttendeeDetail } from "@/modules/attendees/api/use-attendee-detail";
import { useAttendeeMutations } from "@/modules/attendees/api/use-attendee-mutations";
import { useAttendeeRemarkMutations } from "@/modules/attendees/api/use-attendee-remark-mutations";
import { useAttendeesList } from "@/modules/attendees/api/use-attendees-list";
import { useRelatedAttendeeMutations } from "@/modules/attendees/api/use-related-attendee-mutations";
import type { AttendeeDetailDrawerProps } from "@/modules/attendees/components/attendee-detail-drawer";
import {
  toAssignableItemOption,
  toEventDateOptions,
} from "@/modules/attendees/lib/assigned-items-display";
import { getActiveCustomFields } from "@/modules/attendees/lib/attendee-form-model";
import { filterAttendeeAssignableItems } from "@/modules/attendees/lib/eligible-items";
import type { OpenAttendeeDrawerRoute } from "@/modules/attendees/lib/parse-attendee-route";
import { getAttendeePermissions } from "@/modules/attendees/lib/permissions";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useGuestlists } from "@/modules/guestlists/api/use-guestlists";
import { useEventItemsQuery } from "@/modules/items/api/use-event-items-query";

type PaneDrawerProps = Omit<AttendeeDetailDrawerProps, "onClose">;

export type AttendeeDetailPaneModel = {
  loading: boolean;
  error: boolean;
  drawerProps: PaneDrawerProps | null;
};

export const useAttendeeDetailPaneModel = ({
  guestlistSlug,
  drawerRoute,
  onRefetchList,
}: {
  guestlistSlug: string;
  drawerRoute: OpenAttendeeDrawerRoute;
  onRefetchList: () => void;
}): AttendeeDetailPaneModel => {
  const { event, workspaceSlug, isArchived } = useActiveEvent();
  const eventId = event.id;
  const permissions = useMemo(
    () => getAttendeePermissions(event.permissions),
    [event.permissions],
  );
  const mutations = useAttendeeMutations(eventId);
  const assignedItemMutations = useAssignedItemMutations();
  const remarkMutations = useAttendeeRemarkMutations();
  const relatedMutations = useRelatedAttendeeMutations();

  const resolved = useAttendeeByDisplayId({
    eventId,
    value: drawerRoute.displayId,
    pause: !permissions.canView,
  });
  const attendeeId = resolved.attendee?.id ?? null;

  const detail = useAttendeeDetail({
    attendeeId: attendeeId ?? "",
    includeRemarks: permissions.canViewAttendeeRemarks,
    includeRelatedAttendees: permissions.canViewRelated,
    includeAssignedItems: permissions.canViewAssignedItems,
    pause: !permissions.canView || attendeeId === null,
  });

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

  const [itemsResult] = useEventItemsQuery({
    workspaceSlug,
    eventSlug: event.slug,
    eventId,
    pause: !permissions.canView || !permissions.canAssignItems,
  });
  const eligibleItems = useMemo(() => {
    if (!attendee) return [];
    return filterAttendeeAssignableItems(
      itemsResult.data?.eventBySlug?.items ?? [],
      attendee.guestlist.id,
    ).map((item) => toAssignableItemOption(item, event.timezone));
  }, [attendee, itemsResult.data?.eventBySlug?.items, event.timezone]);

  const eventDates = useMemo(
    () => toEventDateOptions(event.dates, event.timezone),
    [event.dates, event.timezone],
  );

  const relatedList = useAttendeesList({
    eventId,
    includeAssignedItems: false,
    pause: !permissions.canView || !permissions.canManageRelated,
  });
  const relatedCandidates = useMemo(
    () =>
      relatedList.rows.map((row) => ({
        id: row.id,
        name: row.name,
        displayId: row.displayId,
      })),
    [relatedList.rows],
  );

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

  const loading =
    (resolved.fetching && attendeeId === null) ||
    (attendeeId !== null && detail.fetching && !attendee);

  if (resolved.error || detail.error) {
    return { loading: false, error: true, drawerProps: null };
  }

  if (!attendee) {
    return { loading, error: false, drawerProps: null };
  }

  return {
    loading,
    error: false,
    drawerProps: {
      workspaceSlug,
      eventSlug: event.slug,
      guestlistSlug,
      attendee,
      activeTab: drawerRoute.tab,
      activeFields,
      guestlists: guestlistOptions,
      permissions,
      isArchived,
      timezone: event.timezone,
      eligibleItems,
      eventDates,
      relatedCandidates,
      activity,
      mutations,
      assignedItemMutations,
      remarkMutations,
      relatedMutations,
      onChanged: () => {
        detail.refetch();
        onRefetchList();
        if (drawerRoute.tab === "activity") activityFeed.refetch();
      },
    },
  };
};
