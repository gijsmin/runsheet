import { useNavigate, useParams } from "@tanstack/react-router";
import { useMemo } from "react";
import {
  ALL_GUESTLISTS_SLUG,
  type AttendeeDrawerTab,
} from "@/modules/attendees/lib/parse-attendee-route";
import {
  AttendeeDetailPage,
  type AttendeeDetailListContext,
  type TabId,
} from "./attendee-detail-page";
import { useAttendeeDetailPageModel } from "./use-attendee-detail-page-model";

const ATTENDEES_LIST_TO =
  "/$workspaceSlug/events/$eventSlug/attendees/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}" as const;

/** Maps the route's drawer tab to the full-page tab vocabulary. */
const TAB_BY_DRAWER_TAB: Record<AttendeeDrawerTab, TabId> = {
  overview: "overview",
  items: "items",
  remarks: "notes",
  activity: "history",
};

const toTitle = (slug: string) => slug.charAt(0).toUpperCase() + slug.slice(1);

export type AttendeeDetailRoutePageProps = {
  /** Attendee display id from the route (e.g. "GST-21"). */
  displayId: string;
  /** Guestlist scope slug the detail was opened from ("all" or a slug). */
  guestlistSlug: string;
  tab: AttendeeDrawerTab;
};

/**
 * Route container for the full-page attendee detail. Resolves the view model
 * from the adapter and wires "Back to <list>" navigation to the attendees list
 * for the current scope. Data is currently mock (see
 * `useAttendeeDetailPageModel`); the route/component contract is unchanged when
 * real data is wired. Prev/next stay inert until preserved list state exists.
 */
export const AttendeeDetailRoutePage = ({
  displayId,
  guestlistSlug,
  tab,
}: AttendeeDetailRoutePageProps) => {
  const { workspaceSlug, eventSlug } = useParams({ strict: false }) as {
    workspaceSlug: string;
    eventSlug: string;
  };
  const navigate = useNavigate();
  const model = useAttendeeDetailPageModel({ attendeeId: displayId });

  const listContext = useMemo<AttendeeDetailListContext>(
    () => ({
      backLabel:
        guestlistSlug === ALL_GUESTLISTS_SLUG
          ? "Back to attendees"
          : `Back to ${toTitle(guestlistSlug)}`,
      onBack: () => {
        void navigate({
          to: ATTENDEES_LIST_TO,
          params: {
            workspaceSlug,
            eventSlug,
            drawerSegment: guestlistSlug,
            drawerDetailSegment: undefined,
            drawerTabSegment: undefined,
          },
          search: { search: "", status: "all" },
        });
      },
      position: { index: 2, total: 5, suffix: "matching filters" },
    }),
    [navigate, workspaceSlug, eventSlug, guestlistSlug],
  );

  return (
    <AttendeeDetailPage
      data={model.data}
      listContext={listContext}
      defaultTab={TAB_BY_DRAWER_TAB[tab]}
    />
  );
};
