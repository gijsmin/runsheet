import { translate } from "@runsheet/i18n";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { CreateAttendeeRoutePage } from "@/modules/attendees/components/create-attendee-page/create-attendee-route-page";
import {
  type AttendeeListSearch,
  DEFAULT_ATTENDEE_LIST_SEARCH,
  parseAttendeeListSearch,
} from "@/modules/attendees/lib/attendee-list-search";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/attendees/$guestlistSlug/new",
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
      title: translate("attendees.create.title"),
      // Dedicated full-page create renders inside the event shell (real sidebar
      // visible); it brings its own content chrome, no app inset/topbar.
      surface: "workspace",
    },
  },
  component: EventAttendeesCreateRoute,
});

function EventAttendeesCreateRoute() {
  const search = Route.useSearch();
  const { workspaceSlug, eventSlug, guestlistSlug } = Route.useParams();

  return (
    <CreateAttendeeRoutePage
      workspaceSlug={workspaceSlug}
      eventSlug={eventSlug}
      guestlistSlug={guestlistSlug}
      search={search}
    />
  );
}
