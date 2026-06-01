import { createFileRoute, redirect } from "@tanstack/react-router";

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
      replace: true,
    });
  },
  component: () => null,
});
