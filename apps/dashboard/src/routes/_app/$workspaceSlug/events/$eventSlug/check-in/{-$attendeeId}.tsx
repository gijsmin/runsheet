import { translate } from "@runsheet/i18n";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { startTransition } from "react";
import { CheckInPage } from "@/modules/check-in/components/check-in-page";
import {
  type CheckInSearch,
  DEFAULT_CHECK_IN_SEARCH,
  parseCheckInSearch,
} from "@/modules/check-in/lib/check-in-search";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/check-in/{-$attendeeId}",
)({
  validateSearch: (search: Record<string, unknown>): CheckInSearch =>
    parseCheckInSearch(search),
  search: {
    middlewares: [
      stripSearchParams<CheckInSearch, CheckInSearch>(DEFAULT_CHECK_IN_SEARCH),
    ],
  },
  staticData: {
    workspaceSection: "events",
    routeShell: {
      title: translate("events.checkIn.title"),
      // Full-bleed operations surface: event sidebar + the page owns its panes.
      surface: "workspace",
    },
  },
  component: EventCheckInRoute,
});

function EventCheckInRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  // The selected attendee rides in the path as its display id (`CRW-123`);
  // `undefined` is the unselected `/check-in` state.
  const { attendeeId } = Route.useParams();

  return (
    <CheckInPage
      search={search}
      onSearchChange={(next) => {
        startTransition(() => {
          navigate({ search: next, replace: true });
        });
      }}
      selectedDisplayId={attendeeId ?? null}
      onSelectAttendee={(displayId) => {
        // Selection is path state, so push (don't replace) — Back returns to the
        // queue and steps through previously-viewed attendees. Filter/search
        // churn still coalesces via onSearchChange's replace.
        startTransition(() => {
          navigate({
            params: (prev) => ({
              ...prev,
              attendeeId: displayId ?? undefined,
            }),
            search: (prev) => prev,
          });
        });
      }}
    />
  );
}
