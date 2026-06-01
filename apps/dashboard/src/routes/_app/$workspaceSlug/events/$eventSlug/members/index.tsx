import { createFileRoute, redirect } from "@tanstack/react-router";

// The standalone event "Members" section was folded into Settings → Memberships
// by 0025. This obsolete route now redirects so old links/bookmarks resolve to
// the current memberships page instead of a stale "coming soon" placeholder.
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
  component: () => null,
});
