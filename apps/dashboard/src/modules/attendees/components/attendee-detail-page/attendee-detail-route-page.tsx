import { useSidebar } from "@runsheet/ui/components/ui/sidebar";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useMemo } from "react";
import { useAttendeeMutations } from "@/modules/attendees/api/use-attendee-mutations";
import type { AttendeeListSearch } from "@/modules/attendees/lib/attendee-list-search";
import {
  ALL_GUESTLISTS_SLUG,
  ATTENDEES_DETAIL_TO,
  ATTENDEES_LIST_TO,
  type AttendeeDetailTab,
  getAttendeeDetailTabSegment,
} from "@/modules/attendees/lib/attendee-routes";
import { useActiveEvent } from "@/modules/events/context/event-context";
import {
  AttendeeDetailPage,
  type AttendeeDetailListContext,
} from "./attendee-detail-page";
import {
  AttendeeDetailMessage,
  AttendeeDetailSkeleton,
} from "./attendee-detail-states";
import type { AttendeeDetailEditing } from "./attendee-detail-view-model";
import { useAttendeeDetailPageModel } from "./use-attendee-detail-page-model";

const toTitle = (slug: string) => slug.charAt(0).toUpperCase() + slug.slice(1);

export type AttendeeDetailRoutePageProps = {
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
 * the real event sidebar stays visible; the page uses `chrome="embedded"` and
 * never draws the static replica sidebar. The prev/next position indicator is
 * omitted until preserved list state exists; history is not yet mapped.
 */
export const AttendeeDetailRoutePage = ({
  attendeeId,
  guestlistSlug,
  tab,
  search,
}: AttendeeDetailRoutePageProps) => {
  const { workspaceSlug, eventSlug } = useParams({ strict: false }) as {
    workspaceSlug: string;
    eventSlug: string;
  };
  const navigate = useNavigate();
  const { setOpenMobile } = useSidebar();
  const { event } = useActiveEvent();
  const mutations = useAttendeeMutations(event.id);
  const model = useAttendeeDetailPageModel({ attendeeId });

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

  return (
    <AttendeeDetailPage
      data={data}
      listContext={listContext}
      chrome="embedded"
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
      defaultFieldsExpanded={false}
    />
  );
};
