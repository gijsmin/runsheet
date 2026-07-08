import { useCallback, useMemo } from "react";
import { useViewer } from "@/modules/account/api/use-viewer";
import { useAttendeeActivity } from "@/modules/attendees/api/use-attendee-activity";
import { useAttendeeByDisplayId } from "@/modules/attendees/api/use-attendee-by-display-id";
import { useAttendeeDetail } from "@/modules/attendees/api/use-attendee-detail";
import { getReactivatableAssignedItemIds } from "@/modules/attendees/lib/attendee-detail-items";
import {
  emptyValueForType,
  type FieldValue,
  getActiveCustomFields,
} from "@/modules/attendees/lib/attendee-form-model";
import { coerceFieldValue } from "@/modules/attendees/lib/attendee-form-model/field-types";
import { getAttendeePermissions } from "@/modules/attendees/lib/permissions";
import { useActiveEvent } from "@/modules/events/context/event-context";
import {
  type CustomFieldRecord,
  useGuestlists,
} from "@/modules/guestlists/api/use-guestlists";
import {
  type AttendeeDetailData,
  mapAttendeeDetailToViewModel,
} from "./attendee-detail-view-model";

/** Editing context the route container turns into save/approve/decline handlers. */
type AttendeeDetailEditContext = {
  attendeeId: string;
  /** The attendee's guestlist id — scopes the assign-item eligible list. */
  guestlistId: string;
  /** The attendee's selected event date ids — scopes assignable items + dates. */
  eventDateIds: readonly string[];
  activeFields: readonly CustomFieldRecord[];
  storedById: ReadonlyMap<string, FieldValue>;
  /** Declined/revoked copy ids per allocation key — reactivation candidates. */
  reactivatableItemIdsByAllocation: ReadonlyMap<string, readonly string[]>;
  canEditFields: boolean;
  canApprove: boolean;
  canDecline: boolean;
  /** `item.assign`: quick-edit quantity + remove grouped assigned items. */
  canAssignItems: boolean;
  /** `item.approve`: approve / decline / revoke grouped assigned items. */
  canApproveItems: boolean;
  /** Add / edit / remove related attendees. */
  canManageRelated: boolean;
  /** Create attendee remarks. */
  canManageRemarks: boolean;
};

/** History (activity feed) paging exposed to the History tab + Overview link. */
type AttendeeDetailHistory = {
  /** Total activity entries on the server (drives the Overview "view all" link). */
  total: number;
  hasNextPage: boolean;
  loadingMore: boolean;
  loadMore: () => void;
};

export type AttendeeDetailPageModel = {
  /** The mapped view model, or `null` while loading / when unavailable. */
  data: AttendeeDetailData | null;
  loading: boolean;
  /** The display id is valid but no attendee matched it. */
  notFound: boolean;
  /** The viewer lacks `attendee.view`. */
  accessDenied: boolean;
  error: boolean;
  /** Editing context once the record + guestlist fields resolve (else `null`). */
  edit: AttendeeDetailEditContext | null;
  /** Activity-feed paging for the History tab (entries live in `data.history`). */
  history: AttendeeDetailHistory;
  /** Refetches the attendee detail + activity queries (network-only). */
  refetch: () => void;
  /** Awaits the authoritative detail refetch (approve/decline); activity refreshes in the background. */
  refetchAsync: () => Promise<void>;
};

export type AttendeeDetailPageModelArgs = {
  /** Rendered display id from the route (e.g. "CRW-12"). */
  attendeeId: string;
};

/**
 * View-model adapter for the full-page attendee detail route. Resolves the
 * rendered display id → canonical UUID (`useAttendeeByDisplayId`), loads the
 * full record (`useAttendeeDetail`) + the guestlist's active custom fields
 * (`useGuestlists`), and maps them to the page view model. Also exposes the
 * `edit` context (active fields, stored values, permission flags) the route
 * container uses to wire inline-edit + approve/decline. The History timeline is
 * loaded separately from the paginated activity feed and injected into
 * `data.history`.
 */
export const useAttendeeDetailPageModel = ({
  attendeeId,
}: AttendeeDetailPageModelArgs): AttendeeDetailPageModel => {
  const { event, isArchived } = useActiveEvent();
  const { viewer } = useViewer();
  const permissions = useMemo(
    () => getAttendeePermissions(event.permissions),
    [event.permissions],
  );
  const canView = permissions.canView;

  // Resolve the rendered display id (CRW-12) → canonical attendee UUID.
  const resolved = useAttendeeByDisplayId({
    eventId: event.id,
    value: attendeeId,
    pause: !canView,
  });
  const resolvedId = resolved.attendee?.id ?? null;

  // Load the full detail by UUID once resolved (includes gated by permission).
  const detail = useAttendeeDetail({
    attendeeId: resolvedId,
    includeRemarks: permissions.canViewAttendeeRemarks,
    includeRelatedAttendees: permissions.canViewRelated,
    includeAssignedItems: permissions.canViewAssignedItems,
    pause: !canView || resolvedId === null,
  });
  const record = detail.attendee;

  // The attendee's guestlist active custom fields back every detail row (filled
  // or empty) and the inline-edit value set.
  const guestlistsQuery = useGuestlists(event.id, undefined, {
    paused: !canView,
  });
  const activeFields = useMemo<readonly CustomFieldRecord[]>(() => {
    if (!record) return [];
    const guestlist = guestlistsQuery.guestlists.find(
      (entry) => entry.id === record.guestlist.id,
    );
    return guestlist ? getActiveCustomFields(guestlist.customFields) : [];
  }, [record, guestlistsQuery.guestlists]);
  const storedById = useMemo<ReadonlyMap<string, FieldValue>>(() => {
    const map = new Map<string, FieldValue>();
    for (const field of activeFields) {
      const stored = record?.customFieldValues.find(
        (entry) => entry.customField.id === field.id,
      );
      map.set(
        field.id,
        stored ? coerceFieldValue(stored.value) : emptyValueForType(field.type),
      );
    }
    return map;
  }, [activeFields, record]);

  // Activity feed (History tab + Overview preview) — loaded separately from the
  // detail query, paginated, and gated by `attendee.activity.view`.
  const activity = useAttendeeActivity({
    attendeeId: resolvedId,
    pause: !canView || !permissions.canViewActivity || resolvedId === null,
  });

  const data = useMemo<AttendeeDetailData | null>(() => {
    if (!record) return null;
    const base = mapAttendeeDetailToViewModel({
      record,
      event: { name: event.name, timezone: event.timezone, dates: event.dates },
      viewer,
      activeFields,
      storedById,
      canViewCheckIn: permissions.canViewCheckIn,
      // The feed is newest-first, so the first row is the most recent activity —
      // it keeps "Last updated" honest when item/remark/related changes (which
      // don't bump the attendee record's `updatedAt`) are more recent.
      latestActivityAt: activity.rows[0]?.createdAt ?? null,
    });
    // History comes from the activity feed, not the detail record. The raw rows
    // render through the shared activity display (no attendee-specific parser).
    return { ...base, history: activity.rows };
  }, [
    record,
    event.name,
    event.timezone,
    event.dates,
    viewer,
    activeFields,
    storedById,
    permissions.canViewCheckIn,
    activity.rows,
  ]);

  const edit = useMemo<AttendeeDetailEditContext | null>(
    () =>
      record && canView
        ? {
            attendeeId: record.id,
            guestlistId: record.guestlist.id,
            eventDateIds: record.eventDates.map((date) => date.id),
            activeFields,
            storedById,
            reactivatableItemIdsByAllocation: getReactivatableAssignedItemIds(
              record.assignedItems,
            ),
            canEditFields: permissions.canUpdate && !isArchived,
            canApprove: permissions.canApprove && !isArchived,
            canDecline: permissions.canDecline && !isArchived,
            canAssignItems: permissions.canAssignItems && !isArchived,
            canApproveItems: permissions.canApproveItems && !isArchived,
            canManageRelated: permissions.canManageRelated && !isArchived,
            canManageRemarks:
              permissions.canManageAttendeeRemarks && !isArchived,
          }
        : null,
    [record, canView, activeFields, storedById, permissions, isArchived],
  );

  const loading =
    canView &&
    (resolved.fetching ||
      (resolvedId !== null && detail.fetching && !record) ||
      // Record loaded but its guestlist fields are still resolving — keep the
      // skeleton so the detail rows don't flash empty then fill in.
      (record !== null &&
        guestlistsQuery.fetching &&
        activeFields.length === 0));
  const notFound = canView && !resolved.fetching && resolved.attendee === null;
  const error = Boolean(resolved.error || detail.error);

  // Mutations on the detail surface (assign item, related, remarks) also produce
  // activity, so a single refetch refreshes both the record and the feed.
  const refetch = useCallback(() => {
    detail.refetch();
    void activity.refetch();
  }, [detail.refetch, activity.refetch]);

  const refetchAsync = useCallback(async () => {
    await detail.refetchAsync();
    void activity.refetch();
  }, [detail.refetchAsync, activity.refetch]);

  const history = useMemo<AttendeeDetailHistory>(
    () => ({
      total: activity.totalCount ?? activity.rows.length,
      hasNextPage: activity.hasNextPage,
      loadingMore: activity.loadingMore,
      loadMore: activity.loadMore,
    }),
    [
      activity.totalCount,
      activity.rows.length,
      activity.hasNextPage,
      activity.loadingMore,
      activity.loadMore,
    ],
  );

  return {
    data,
    loading,
    notFound,
    accessDenied: !canView,
    error,
    edit,
    history,
    refetch,
    refetchAsync,
  };
};
