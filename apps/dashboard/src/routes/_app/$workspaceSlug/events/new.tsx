import { translate } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { CreateEventPage } from "@/modules/events/create-event/create-event-page";
import { useActiveWorkspace } from "@/modules/workspaces/context/workspace-context";

export const Route = createFileRoute("/_app/$workspaceSlug/events/new")({
  staticData: {
    workspaceSection: "events",
    routeShell: {
      title: translate("events.create.title"),
      breadcrumbs: [{ label: translate("events.create.title") }],
    },
  },
  component: WorkspaceEventCreateRoute,
});

function WorkspaceEventCreateRoute() {
  const workspace = useActiveWorkspace();

  return <CreateEventPage workspace={workspace} />;
}
