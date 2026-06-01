import { translate } from "@runsheet/i18n";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { startTransition } from "react";
import { EventsIndexPage } from "@/modules/events/components/events-index-page";
import {
  DEFAULT_EVENT_LIST_SEARCH,
  type EventListSearch,
  parseEventListSearch,
} from "@/modules/events/lib/event-list-search";
import { useActiveWorkspace } from "@/modules/workspaces/context/workspace-context";

export const Route = createFileRoute("/_app/$workspaceSlug/events/")({
  validateSearch: (search: Record<string, unknown>): EventListSearch =>
    parseEventListSearch(search),
  search: {
    middlewares: [
      stripSearchParams<EventListSearch, EventListSearch>(
        DEFAULT_EVENT_LIST_SEARCH,
      ),
    ],
  },
  staticData: {
    workspaceSection: "events",
    routeShell: {
      title: translate("shell.breadcrumbs.events"),
      breadcrumbs: [{ label: translate("shell.breadcrumbs.events") }],
    },
  },
  component: WorkspaceEventsIndexRoute,
});

function WorkspaceEventsIndexRoute() {
  const workspace = useActiveWorkspace();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <EventsIndexPage
      workspace={workspace}
      search={search}
      onSearchChange={(nextSearch) => {
        startTransition(() => {
          navigate({ search: nextSearch, replace: true });
        });
      }}
    />
  );
}
