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
  "/_app/$workspaceSlug/events/$eventSlug/attendees/$guestlistSlug/",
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
      // Shares the event shell: real event sidebar + the list owns its own
      // workspace layout (no app inset/topbar).
      surface: "workspace",
    },
  },
  component: EventAttendeesListRoute,
});

function EventAttendeesListRoute() {
  const search = Route.useSearch();
  const { workspaceSlug, eventSlug, guestlistSlug } = Route.useParams();
  const navigate = Route.useNavigate();

  return (
    <EventAttendeesRoute
      workspaceSlug={workspaceSlug}
      eventSlug={eventSlug}
      guestlistSlug={guestlistSlug}
      search={search}
      createActive={false}
      onSearchChange={(nextSearch) => {
        startTransition(() => {
          navigate({ search: nextSearch, replace: true });
        });
      }}
    />
  );
}
