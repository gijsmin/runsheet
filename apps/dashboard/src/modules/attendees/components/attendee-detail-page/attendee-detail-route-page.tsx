import { useSidebar } from "@runsheet/ui/components/ui/sidebar";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useMemo } from "react";
import type { AttendeeListSearch } from "@/modules/attendees/lib/attendee-list-search";
import {
  ALL_GUESTLISTS_SLUG,
  ATTENDEES_DETAIL_TO,
  ATTENDEES_LIST_TO,
  type AttendeeDetailTab,
  getAttendeeDetailTabSegment,
} from "@/modules/attendees/lib/attendee-routes";
import {
  AttendeeDetailPage,
  type AttendeeDetailListContext,
} from "./attendee-detail-page";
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
 * Route container for the full-page attendee detail. Resolves the view model
 * from the adapter, drives the route-addressable tabs, and wires "Back to
 * <list>" navigation to the attendees list for the current scope — carrying the
 * list filters so returning restores the filtered list. Renders inside the
 * normal event shell (`workspace` surface) so the real event sidebar stays
 * visible; the page uses `chrome="embedded"` and never draws the static replica
 * sidebar. Data is currently mock (see `useAttendeeDetailPageModel`); the
 * route/component contract is unchanged when real data is wired. Prev/next stay
 * inert until preserved list state exists.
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
      position: { index: 2, total: 5, suffix: "matching filters" },
    }),
    [navigate, workspaceSlug, eventSlug, guestlistSlug, search],
  );

  return (
    <AttendeeDetailPage
      data={model.data}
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
    />
  );
};
