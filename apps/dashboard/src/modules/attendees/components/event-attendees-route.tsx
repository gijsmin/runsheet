import { useNavigate } from "@tanstack/react-router";
import { AttendeesListPage } from "@/modules/attendees/components/attendees-list-page";
import type { AttendeeListSearch } from "@/modules/attendees/lib/attendee-list-search";
import {
  ATTENDEES_CREATE_TO,
  ATTENDEES_DETAIL_TO,
  ATTENDEES_LIST_TO,
  normalizeGuestlistSlug,
} from "@/modules/attendees/lib/attendee-routes";

type EventAttendeesRouteProps = {
  workspaceSlug: string;
  eventSlug: string;
  guestlistSlug: string;
  /** Validated list search (filters) from the current route. */
  search: AttendeeListSearch;
  /** Update the current route's search in place (owned by the route file). */
  onSearchChange: (search: AttendeeListSearch) => void;
};

/**
 * Container for the attendee list route: renders `AttendeesListPage` and owns
 * cross-route navigation — selecting a guestlist, opening the dedicated create
 * page (`/attendees/{scope}/new`), and opening an attendee's detail page. The
 * owning route file supplies the typed `search` + in-place `onSearchChange`.
 */
export const EventAttendeesRoute = ({
  workspaceSlug,
  eventSlug,
  guestlistSlug,
  search,
  onSearchChange,
}: EventAttendeesRouteProps) => {
  const navigate = useNavigate();
  // Defensive normalization keeps callers stable if a future route omits scope.
  const scope = normalizeGuestlistSlug(guestlistSlug);

  return (
    <AttendeesListPage
      guestlistSlug={scope}
      search={search}
      onSearchChange={onSearchChange}
      onSelectGuestlist={(slug) => {
        void navigate({
          to: ATTENDEES_LIST_TO,
          params: { workspaceSlug, eventSlug, guestlistSlug: slug },
          search,
        });
      }}
      onCreate={() => {
        void navigate({
          to: ATTENDEES_CREATE_TO,
          params: { workspaceSlug, eventSlug, guestlistSlug: scope },
          search,
        });
      }}
      onOpenAttendee={({ displayId, guestlistSlug: openScope }) => {
        void navigate({
          to: ATTENDEES_DETAIL_TO,
          params: {
            workspaceSlug,
            eventSlug,
            // Default to the current scope; opening a row keeps `all` as `all`.
            guestlistSlug: openScope ?? scope,
            attendeeId: displayId,
            tab: undefined,
          },
          search,
        });
      }}
    />
  );
};
