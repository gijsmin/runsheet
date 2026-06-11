import { translate } from "@runsheet/i18n";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { startTransition } from "react";
import { EventAttendeesRoute } from "@/modules/attendees/components/event-attendees-route";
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
      title: translate("attendees.list.title"),
      // Create renders the list + create pane (side slot) in the event shell.
      surface: "workspace",
    },
  },
  component: EventAttendeesCreateRoute,
});

function EventAttendeesCreateRoute() {
  const search = Route.useSearch();
  const { workspaceSlug, eventSlug, guestlistSlug } = Route.useParams();
  const navigate = Route.useNavigate();

  return (
    <EventAttendeesRoute
      workspaceSlug={workspaceSlug}
      eventSlug={eventSlug}
      guestlistSlug={guestlistSlug}
      search={search}
      createActive
      onSearchChange={(nextSearch) => {
        startTransition(() => {
          navigate({ search: nextSearch, replace: true });
        });
      }}
    />
  );
}
