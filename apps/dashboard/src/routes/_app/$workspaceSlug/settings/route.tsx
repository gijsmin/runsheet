import { translate } from "@runsheet/i18n";
import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/$workspaceSlug/settings")({
  staticData: {
    workspaceSection: "settings",
    routeShell: {
      title: translate("shell.breadcrumbs.settings"),
      breadcrumbs: [{ label: translate("shell.breadcrumbs.settings") }],
    },
  },
  component: WorkspaceSettingsRoute,
});

function WorkspaceSettingsRoute() {
  return <Outlet />;
}
