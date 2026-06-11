import { useNavigate, useParams } from "@tanstack/react-router";
import { AttendeesListPage } from "@/modules/attendees/components/attendees-list-page";
import type { AttendeeListSearch } from "@/modules/attendees/lib/attendee-list-search";
import {
  ATTENDEES_CREATE_TO,
  ATTENDEES_DETAIL_TO,
  ATTENDEES_LIST_TO,
  normalizeGuestlistSlug,
} from "@/modules/attendees/lib/attendee-routes";

type EventAttendeesRouteProps = {
  /** Validated list search (filters) from the current route. */
  search: AttendeeListSearch;
  /** Update the current route's search in place (owned by the route file). */
  onSearchChange: (search: AttendeeListSearch) => void;
  /** True on the create route (`/attendees/{scope}/new`). */
  createActive: boolean;
};

/**
 * Shared container for the attendee list and create routes — both render the
 * list (`AttendeesListPage`); the create route just mounts the create pane in
 * the side slot (`createActive`). Owns the cross-route navigation: selecting a
 * guestlist, opening create, opening an attendee's detail page, and closing
 * create. The owning route file supplies the typed `search` + in-place
 * `onSearchChange` (stays on the current route).
 */
export const EventAttendeesRoute = ({
  search,
  onSearchChange,
  createActive,
}: EventAttendeesRouteProps) => {
  const { workspaceSlug, eventSlug, guestlistSlug } = useParams({
    strict: false,
  }) as {
    workspaceSlug: string;
    eventSlug: string;
    guestlistSlug?: string;
  };
  const navigate = useNavigate();
  // A missing `{-$guestlistSlug}` segment is the `all` scope.
  const scope = normalizeGuestlistSlug(guestlistSlug);

  return (
    <AttendeesListPage
      guestlistSlug={scope}
      search={search}
      createActive={createActive}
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
      onCloseCreate={() => {
        void navigate({
          to: ATTENDEES_LIST_TO,
          params: { workspaceSlug, eventSlug, guestlistSlug: scope },
          search,
          replace: true,
        });
      }}
    />
  );
};
