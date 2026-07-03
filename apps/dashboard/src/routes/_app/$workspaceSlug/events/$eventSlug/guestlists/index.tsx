import { createFileRoute, redirect } from "@tanstack/react-router";
import { DEFAULT_GUESTLIST_LIST_SEARCH } from "@/modules/guestlists/lib/guestlist-list-search";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/guestlists/",
)({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/$workspaceSlug/events/$eventSlug/settings/guestlists/{-$guestlistId}/{-$tab}",
      params: {
        workspaceSlug: params.workspaceSlug,
        eventSlug: params.eventSlug,
        guestlistId: undefined,
        tab: undefined,
      },
      search: DEFAULT_GUESTLIST_LIST_SEARCH,
      replace: true,
    });
  },
});
