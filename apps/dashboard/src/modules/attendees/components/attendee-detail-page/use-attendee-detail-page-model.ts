import { useMemo } from "react";
import { useViewer } from "@/modules/account/api/use-viewer";
import { useAttendeeByDisplayId } from "@/modules/attendees/api/use-attendee-by-display-id";
import { useAttendeeDetail } from "@/modules/attendees/api/use-attendee-detail";
import { getAttendeePermissions } from "@/modules/attendees/lib/permissions";
import { useActiveEvent } from "@/modules/events/context/event-context";
import {
  type AttendeeDetailData,
  mapAttendeeDetailToViewModel,
} from "./attendee-detail-view-model";

export type AttendeeDetailPageModel = {
  /** The mapped view model, or `null` while loading / when unavailable. */
  data: AttendeeDetailData | null;
  loading: boolean;
  /** The display id is valid but no attendee matched it. */
  notFound: boolean;
  /** The viewer lacks `attendee.view`. */
  accessDenied: boolean;
  error: boolean;
};

export type AttendeeDetailPageModelArgs = {
  /** Rendered display id from the route (e.g. "CRW-12"). */
  attendeeId: string;
};

/**
 * View-model adapter for the full-page attendee detail route. Resolves the
 * rendered display id → canonical UUID (`useAttendeeByDisplayId`), loads the
 * full record (`useAttendeeDetail`), and maps it to the page view model. The
 * presentational `AttendeeDetailPage` and the route container are unchanged;
 * this hook is the single seam to the data layer. History is not yet wired
 * (the mapper returns an empty timeline) — see `attendee-detail-view-model`.
 */
export const useAttendeeDetailPageModel = ({
  attendeeId,
}: AttendeeDetailPageModelArgs): AttendeeDetailPageModel => {
  const { event } = useActiveEvent();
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

  const data = useMemo<AttendeeDetailData | null>(
    () =>
      record
        ? mapAttendeeDetailToViewModel({
            record,
            event: { name: event.name, timezone: event.timezone },
            viewer,
          })
        : null,
    [record, event.name, event.timezone, viewer],
  );

  const loading =
    canView &&
    (resolved.fetching || (resolvedId !== null && detail.fetching && !record));
  const notFound = canView && !resolved.fetching && resolved.attendee === null;
  const error = Boolean(resolved.error || detail.error);

  return {
    data,
    loading,
    notFound,
    accessDenied: !canView,
    error,
  };
};
