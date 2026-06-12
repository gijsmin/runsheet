import { useSidebar } from "@runsheet/ui/components/ui/sidebar";
import { useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { useAttendeeDetailItemActions } from "@/modules/attendees/api/use-attendee-detail-item-actions";
import { useAttendeeMutations } from "@/modules/attendees/api/use-attendee-mutations";
import { toAssignableItemOption } from "@/modules/attendees/lib/assigned-items-display";
import type { AttendeeListSearch } from "@/modules/attendees/lib/attendee-list-search";
import {
  ALL_GUESTLISTS_SLUG,
  ATTENDEES_DETAIL_TO,
  ATTENDEES_LIST_TO,
  type AttendeeDetailTab,
  getAttendeeDetailTabSegment,
} from "@/modules/attendees/lib/attendee-routes";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useEventItemsQuery } from "@/modules/items/api/use-event-items-query";
import {
  type AttendeeDetailListContext,
  AttendeeDetailPage,
} from "./attendee-detail-page";
import {
  AttendeeDetailMessage,
  AttendeeDetailSkeleton,
} from "./attendee-detail-states";
import type {
  AttendeeDetailEditing,
  AttendeeDetailItemEditing,
} from "./attendee-detail-view-model";
import { useAttendeeDetailPageModel } from "./use-attendee-detail-page-model";

const toTitle = (slug: string) => slug.charAt(0).toUpperCase() + slug.slice(1);

export type AttendeeDetailRoutePageProps = {
  workspaceSlug: string;
  eventSlug: string;
  /** Rendered display id of the open attendee (e.g. "CRW-12"). */
  attendeeId: string;
  /** Guestlist scope slug the detail was opened from ("all" or a slug). */
  guestlistSlug: string;
  /** Active detail tab parsed from the optional `{-$tab}` segment. */
  tab: AttendeeDetailTab;
  /** List filters carried back to the list and across tab changes. */
  search: AttendeeListSearch;
};

/**
 * Route container for the full-page attendee detail. Resolves the real record
 * via `useAttendeeDetailPageModel` (display id → UUID → detail), drives the
 * route-addressable tabs, and wires "Back to <list>" navigation carrying the
 * list filters. Renders inside the normal event shell (`workspace` surface) so
 * the real event sidebar stays visible. The prev/next position indicator is
 * omitted until preserved list state exists; history is not yet mapped.
 */
export const AttendeeDetailRoutePage = ({
  workspaceSlug,
  eventSlug,
  attendeeId,
  guestlistSlug,
  tab,
  search,
}: AttendeeDetailRoutePageProps) => {
  const navigate = useNavigate();
  const { setOpenMobile } = useSidebar();
  const { event } = useActiveEvent();
  const mutations = useAttendeeMutations(event.id);
  const model = useAttendeeDetailPageModel({ attendeeId });
  // Item quick-edit runner (hooks must be unconditional; the real attendee UUID
  // + approve flag arrive once `model.edit` resolves, before any row is shown).
  const itemActions = useAttendeeDetailItemActions({
    attendeeId: model.edit?.attendeeId ?? "",
    canApprove: model.edit?.canApproveItems ?? false,
    refetch: model.refetch,
  });

  // Per-item valid event dates power the expanded editor's Add date(s) options.
  // The event item catalog already carries each item's targeting (`appliesToMode`
  // + `dates`); only loaded when the viewer can assign items.
  const [itemsResult] = useEventItemsQuery({
    workspaceSlug,
    eventSlug,
    eventId: event.id,
    pause: !(model.edit?.canAssignItems ?? false),
  });
  const itemDateOptionsByItemId = useMemo(
    () =>
      new Map(
        (itemsResult.data?.eventBySlug?.items ?? []).map((item) => [
          item.id,
          toAssignableItemOption(item, event.timezone).dates,
        ]),
      ),
    [itemsResult.data?.eventBySlug?.items, event.timezone],
  );

  const listContext = useMemo<AttendeeDetailListContext>(
    () => ({
      backLabel:
        guestlistSlug === ALL_GUESTLISTS_SLUG
          ? "Back to attendees"
          : `Back to ${toTitle(guestlistSlug)}`,
      onBack: () => {
        void navigate({
          to: ATTENDEES_LIST_TO,
          params: { workspaceSlug, eventSlug, guestlistSlug },
          search,
        });
      },
    }),
    [navigate, workspaceSlug, eventSlug, guestlistSlug, search],
  );

  if (model.accessDenied) {
    return (
      <AttendeeDetailMessage
        title="No access"
        description="You do not have permission to view this attendee."
        backLabel={listContext.backLabel}
        onBack={listContext.onBack}
      />
    );
  }
  if (model.loading) {
    return <AttendeeDetailSkeleton backLabel={listContext.backLabel} />;
  }
  const data = model.data;
  if (!data || model.notFound || model.error) {
    return (
      <AttendeeDetailMessage
        title={model.error ? "Could not load attendee" : "Attendee not found"}
        description={
          model.error
            ? "Something went wrong loading this attendee. Please try again."
            : "This attendee may have been removed, or the link is invalid."
        }
        backLabel={listContext.backLabel}
        onBack={listContext.onBack}
      />
    );
  }

  const edit = model.edit;
  const editing: AttendeeDetailEditing | undefined = edit
    ? {
        canEditFields: edit.canEditFields,
        activeFields: edit.activeFields,
        storedById: edit.storedById,
        onSaveName: (value) =>
          mutations.updateAttendee(edit.attendeeId, { name: value }),
        onSaveEmail: (value) =>
          mutations.updateAttendee(edit.attendeeId, { email: value }),
        onSaveCustomFields: (entries) =>
          mutations.setAttendeeCustomFieldValues(edit.attendeeId, {
            values: entries,
          }),
        canApprove: edit.canApprove,
        canDecline: edit.canDecline,
        onApprove: () => mutations.approveAttendee(edit.attendeeId),
        onDecline: () => mutations.declineAttendee(edit.attendeeId),
      }
    : undefined;
  // Grouped-row quick edits run through the item-actions hook, gated per row by
  // the viewer's `item.assign` / `item.approve` permissions + copy eligibility.
  const itemEditing: AttendeeDetailItemEditing | undefined = edit
    ? {
        canManage: edit.canAssignItems,
        canApprove: edit.canApproveItems,
        busyGroupKey: itemActions.busyGroupKey,
        itemDateOptionsByItemId,
        onSaveAllocations: itemActions.saveAllocations,
        onRemoveGroup: itemActions.removeGroup,
        onApprove: itemActions.approveGroup,
        onDecline: itemActions.declineGroup,
        onRevoke: itemActions.revokeGroup,
      }
    : undefined;

  return (
    <AttendeeDetailPage
      data={data}
      listContext={listContext}
      activeTab={tab}
      onTabChange={(next) => {
        void navigate({
          to: ATTENDEES_DETAIL_TO,
          params: {
            workspaceSlug,
            eventSlug,
            guestlistSlug,
            attendeeId,
            tab: getAttendeeDetailTabSegment(next),
          },
          search,
        });
      }}
      onRequestMenu={() => setOpenMobile(true)}
      editing={editing}
      itemEditing={itemEditing}
      defaultFieldsExpanded={false}
    />
  );
};
