import { translate } from "@runsheet/i18n";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { startTransition, useMemo } from "react";
import { AttendeeDetailRoutePage } from "@/modules/attendees/components/attendee-detail-page/attendee-detail-route-page";
import { AttendeesListPage } from "@/modules/attendees/components/attendees-list-page";
import {
  type AttendeeListSearch,
  DEFAULT_ATTENDEE_LIST_SEARCH,
  parseAttendeeListSearch,
} from "@/modules/attendees/lib/attendee-list-search";
import {
  CREATE_DRAWER_SEGMENT,
  parseAttendeeRoute,
} from "@/modules/attendees/lib/parse-attendee-route";

const NAVIGATE_TO =
  "/$workspaceSlug/events/$eventSlug/attendees/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}" as const;

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/attendees/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}",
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
      // An open attendee detail renders full-bleed (its own sidebar + panel);
      // the list + create pane keep the standard workspace chrome.
      surface: ({ currentMatch }) => {
        const detailSegment = (
          currentMatch.params as { drawerDetailSegment?: string }
        ).drawerDetailSegment;
        return detailSegment && detailSegment !== CREATE_DRAWER_SEGMENT
          ? "fullscreen"
          : "workspace";
      },
    },
  },
  component: EventAttendeesRoute,
});

function EventAttendeesRoute() {
  const search = Route.useSearch();
  const {
    workspaceSlug,
    eventSlug,
    drawerSegment,
    drawerDetailSegment,
    drawerTabSegment,
  } = Route.useParams();
  const navigate = Route.useNavigate();

  // Path segments map to: guestlist scope slug (`all` or a guestlist slug) /
  // attendee display id / detail tab — e.g. `/attendees/crew/CRW-12/notes`.
  const routeState = useMemo(
    () =>
      parseAttendeeRoute({
        drawerSegment,
        drawerDetailSegment,
        drawerTabSegment,
      }),
    [drawerSegment, drawerDetailSegment, drawerTabSegment],
  );
  const guestlistSlug = routeState.guestlistSlug;

  // The attendee detail is its own full-page surface (fullscreen, no app
  // sidebar) — not the split-view drawer.
  if (routeState.drawer.kind === "attendee") {
    return (
      <AttendeeDetailRoutePage
        displayId={routeState.drawer.displayId}
        guestlistSlug={guestlistSlug}
        tab={routeState.drawer.tab}
      />
    );
  }

  // Status + search are carried through every navigation so changing the
  // guestlist scope or opening/closing the drawer never resets the filters.
  const carrySearch = (
    current: Partial<AttendeeListSearch>,
  ): AttendeeListSearch => ({
    search: current.search ?? DEFAULT_ATTENDEE_LIST_SEARCH.search,
    status: current.status ?? DEFAULT_ATTENDEE_LIST_SEARCH.status,
  });

  return (
    <AttendeesListPage
      guestlistSlug={guestlistSlug}
      search={search}
      onSearchChange={(nextSearch) => {
        startTransition(() => {
          navigate({ search: nextSearch, replace: true });
        });
      }}
      onSelectGuestlist={(slug) => {
        navigate({
          to: NAVIGATE_TO,
          params: {
            workspaceSlug,
            eventSlug,
            drawerSegment: slug,
            drawerDetailSegment: undefined,
            drawerTabSegment: undefined,
          },
          search: carrySearch,
        });
      }}
      onCreate={() => {
        // Route-driven create: `/attendees/{scope}/new` opens the create pane
        // in the side slot, keeping the current guestlist scope + filters.
        navigate({
          to: NAVIGATE_TO,
          params: {
            workspaceSlug,
            eventSlug,
            drawerSegment: guestlistSlug,
            drawerDetailSegment: CREATE_DRAWER_SEGMENT,
            drawerTabSegment: undefined,
          },
          search: carrySearch,
        });
      }}
      drawer={{
        drawerRoute: routeState.drawer,
        onOpenAttendee: ({ displayId, guestlistSlug: scope }) => {
          navigate({
            to: NAVIGATE_TO,
            params: {
              workspaceSlug,
              eventSlug,
              // Default to the current scope; opening a row keeps `all` as `all`.
              drawerSegment: scope ?? guestlistSlug,
              drawerDetailSegment: displayId,
              drawerTabSegment: undefined,
            },
            search: carrySearch,
          });
        },
        onClose: () => {
          navigate({
            to: NAVIGATE_TO,
            params: {
              workspaceSlug,
              eventSlug,
              // Keep the current guestlist scope; only drop the open attendee.
              drawerSegment: guestlistSlug,
              drawerDetailSegment: undefined,
              drawerTabSegment: undefined,
            },
            search: carrySearch,
            replace: true,
          });
        },
      }}
    />
  );
}
