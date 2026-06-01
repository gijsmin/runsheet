import { translate } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { WorkspaceSettingsIndexPage } from "@/modules/workspaces/settings/components/workspace-settings-index-page";
import { getSettingsBreadcrumbs } from "@/modules/workspaces/settings/lib/settings-route-shell";

export const Route = createFileRoute("/_app/$workspaceSlug/settings/")({
  staticData: {
    workspaceSection: "settings",
    routeShell: {
      title: translate("workspaceSettings.title"),
      breadcrumbs: getSettingsBreadcrumbs("workspace"),
    },
  },
  component: WorkspaceSettingsIndexRoute,
});

function WorkspaceSettingsIndexRoute() {
  const workspace = useActiveWorkspace();
  return <WorkspaceSettingsIndexPage activeWorkspace={workspace} />;
}
