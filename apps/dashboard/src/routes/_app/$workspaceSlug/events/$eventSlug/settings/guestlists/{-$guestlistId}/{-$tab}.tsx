import { translate } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { GuestlistsPage } from "@/modules/guestlists/components/guestlists-page";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/settings/guestlists/{-$guestlistId}/{-$tab}",
)({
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
  return <GuestlistsPage />;
}
