import { useMemo } from "react";
import { useViewer } from "@/modules/account/api/use-viewer";
import { useAttendeeByDisplayId } from "@/modules/attendees/api/use-attendee-by-display-id";
import { useAttendeeDetail } from "@/modules/attendees/api/use-attendee-detail";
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
export type AttendeeDetailEditContext = {
  attendeeId: string;
  activeFields: readonly CustomFieldRecord[];
  storedById: ReadonlyMap<string, FieldValue>;
  canEditFields: boolean;
  canApprove: boolean;
  canDecline: boolean;
  /** `item.assign`: quick-edit quantity + remove grouped assigned items. */
  canAssignItems: boolean;
  /** `item.approve`: approve / decline / revoke grouped assigned items. */
  canApproveItems: boolean;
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
  /** Refetches the attendee detail query (network-only) — drives quick-edit refresh. */
  refetch: () => void;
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
 * container uses to wire inline-edit + approve/decline. History is not yet wired
 * (the mapper returns an empty timeline).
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

  const data = useMemo<AttendeeDetailData | null>(
    () =>
      record
        ? mapAttendeeDetailToViewModel({
            record,
            event: { name: event.name, timezone: event.timezone },
            viewer,
            activeFields,
            storedById,
          })
        : null,
    [record, event.name, event.timezone, viewer, activeFields, storedById],
  );

  const edit = useMemo<AttendeeDetailEditContext | null>(
    () =>
      record && canView
        ? {
            attendeeId: record.id,
            activeFields,
            storedById,
            canEditFields: permissions.canUpdate && !isArchived,
            canApprove: permissions.canApprove && !isArchived,
            canDecline: permissions.canDecline && !isArchived,
            canAssignItems: permissions.canAssignItems && !isArchived,
            canApproveItems: permissions.canApproveItems && !isArchived,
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

  return {
    data,
    loading,
    notFound,
    accessDenied: !canView,
    error,
    edit,
    refetch: detail.refetch,
  };
};
