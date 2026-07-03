import { translate } from "@runsheet/i18n";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { startTransition } from "react";
import { ItemListPage } from "@/modules/items/components/item-list-page";
import {
  DEFAULT_ITEM_LIST_SEARCH,
  type ItemListSearch,
  parseItemListSearch,
} from "@/modules/items/lib/item-list-search";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/settings/items/{-$itemId}/{-$tab}",
)({
  validateSearch: (search: Record<string, unknown>): ItemListSearch =>
    parseItemListSearch(search),
  search: {
    middlewares: [
      stripSearchParams<ItemListSearch, ItemListSearch>(
        DEFAULT_ITEM_LIST_SEARCH,
      ),
    ],
  },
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
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <ItemListPage
      search={search}
      onSearchChange={(nextSearch) => {
        startTransition(() => {
          navigate({ search: nextSearch, replace: true });
        });
      }}
    />
  );
}
