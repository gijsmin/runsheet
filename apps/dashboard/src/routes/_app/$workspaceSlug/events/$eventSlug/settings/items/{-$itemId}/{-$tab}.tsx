import { translate } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { ItemListPage } from "@/modules/items/components/item-list-page";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/settings/items/{-$itemId}/{-$tab}",
)({
  staticData: {
    workspaceSection: "events",
    routeShell: {
      title: translate("items.title"),
      surface: "workspace",
    },
  },
  component: EventSettingsItemsRoute,
});

function EventSettingsItemsRoute() {
  return <ItemListPage />;
}
