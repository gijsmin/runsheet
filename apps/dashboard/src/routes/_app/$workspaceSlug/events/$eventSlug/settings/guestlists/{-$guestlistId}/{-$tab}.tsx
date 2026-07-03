import { translate } from "@runsheet/i18n";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { startTransition } from "react";
import { GuestlistsPage } from "@/modules/guestlists/components/guestlists-page";
import {
  DEFAULT_GUESTLIST_LIST_SEARCH,
  type GuestlistListSearch,
  parseGuestlistListSearch,
} from "@/modules/guestlists/lib/guestlist-list-search";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/settings/guestlists/{-$guestlistId}/{-$tab}",
)({
  validateSearch: (search: Record<string, unknown>): GuestlistListSearch =>
    parseGuestlistListSearch(search),
  search: {
    middlewares: [
      stripSearchParams<GuestlistListSearch, GuestlistListSearch>(
        DEFAULT_GUESTLIST_LIST_SEARCH,
      ),
    ],
  },
  staticData: {
    workspaceSection: "events",
    routeShell: {
      title: translate("guestlists.title"),
      surface: "workspace",
    },
  },
  component: EventSettingsGuestlistsRoute,
});

function EventSettingsGuestlistsRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <GuestlistsPage
      search={search}
      onSearchChange={(nextSearch) => {
        startTransition(() => {
          navigate({ search: nextSearch, replace: true });
        });
      }}
    />
  );
}
