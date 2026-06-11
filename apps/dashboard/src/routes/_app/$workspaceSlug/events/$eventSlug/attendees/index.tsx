import { createFileRoute, redirect } from "@tanstack/react-router";
import { DEFAULT_ATTENDEE_LIST_SEARCH } from "@/modules/attendees/lib/attendee-list-search";
import {
  ALL_GUESTLISTS_SLUG,
  ATTENDEES_LIST_TO,
} from "@/modules/attendees/lib/attendee-routes";

/**
 * Bare `/attendees` has no guestlist scope; redirect to the `all` list so the
 * required `$guestlistSlug` segment is always present.
 */
export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/attendees/",
)({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: ATTENDEES_LIST_TO,
      params: { ...params, guestlistSlug: ALL_GUESTLISTS_SLUG },
      search: DEFAULT_ATTENDEE_LIST_SEARCH,
    });
  },
});
