import { translate } from "@runsheet/i18n";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { AttendeeDetailRoutePage } from "@/modules/attendees/components/attendee-detail-page/attendee-detail-route-page";
import {
  type AttendeeListSearch,
  DEFAULT_ATTENDEE_LIST_SEARCH,
  parseAttendeeListSearch,
} from "@/modules/attendees/lib/attendee-list-search";
import { parseAttendeeDetailTab } from "@/modules/attendees/lib/attendee-routes";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/attendees/$guestlistSlug/$attendeeId/{-$tab}",
)({
  validateSearch: (search: Record<string, unknown>): AttendeeListSearch =>
    parseAttendeeListSearch(search),
  search: {
    middlewares: [
      stripSearchParams<AttendeeListSearch, AttendeeListSearch>(
        DEFAULT_ATTENDEE_LIST_SEARCH,
      ),
    ],
  },
  staticData: {
    workspaceSection: "events",
    routeShell: {
      title: translate("attendees.list.title"),
      // Full-page detail renders inside the event shell (real sidebar visible);
      // it brings its own content chrome, no app inset/topbar.
      surface: "workspace",
    },
  },
  component: EventAttendeeDetailRoute,
});

function EventAttendeeDetailRoute() {
  const search = Route.useSearch();
  const { workspaceSlug, eventSlug, guestlistSlug, attendeeId, tab } =
    Route.useParams();

  return (
    <AttendeeDetailRoutePage
      workspaceSlug={workspaceSlug}
      eventSlug={eventSlug}
      attendeeId={attendeeId}
      guestlistSlug={guestlistSlug}
      tab={parseAttendeeDetailTab(tab)}
      search={search}
    />
  );
}
