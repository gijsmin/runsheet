import { createFileRoute, redirect } from "@tanstack/react-router";
import { DEFAULT_ITEM_LIST_SEARCH } from "@/modules/items/lib/item-list-search";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/items/",
)({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/$workspaceSlug/events/$eventSlug/settings/items/{-$itemId}/{-$tab}",
      params: {
        workspaceSlug: params.workspaceSlug,
        eventSlug: params.eventSlug,
        itemId: undefined,
        tab: undefined,
      },
      search: DEFAULT_ITEM_LIST_SEARCH,
      replace: true,
    });
  },
});
