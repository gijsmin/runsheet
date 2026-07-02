import { createFileRoute, redirect } from "@tanstack/react-router";

// Members was folded into Settings → Memberships; keeps old links working.
export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/members/",
)({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/$workspaceSlug/events/$eventSlug/settings/memberships",
      params: {
        workspaceSlug: params.workspaceSlug,
        eventSlug: params.eventSlug,
      },
      replace: true,
    });
  },
});
