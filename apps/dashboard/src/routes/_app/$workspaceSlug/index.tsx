import { createFileRoute, redirect } from "@tanstack/react-router";
import { DEFAULT_EVENT_LIST_SEARCH } from "@/modules/events/lib/event-list-search";

export const Route = createFileRoute("/_app/$workspaceSlug/")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/$workspaceSlug/events",
      params: { workspaceSlug: params.workspaceSlug },
      search: DEFAULT_EVENT_LIST_SEARCH,
      replace: true,
    });
  },
  component: WorkspaceIndexRoute,
});

function WorkspaceIndexRoute() {
  return null;
}
