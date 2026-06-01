import { createFileRoute, redirect } from "@tanstack/react-router";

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
      replace: true,
    });
  },
  component: () => null,
});
