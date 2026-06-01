import { useTranslation } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { MapIcon } from "lucide-react";
import { UnfinishedRouteState } from "@/components/routing/unfinished-route-state";
import { readWorkspaceShellData } from "@/components/shell/route-shell/resolver";
import type { RouteShellResolverContext } from "@/components/shell/route-shell/types";
import { useActiveWorkspace } from "@/modules/workspaces/context/workspace-context";

export const Route = createFileRoute("/_app/$workspaceSlug/$")({
  staticData: {
    workspaceSection: "unknown",
    routeShell: {
      title: workspaceFallbackTitle,
      breadcrumbs: workspaceFallbackBreadcrumbs,
    },
  },
  component: WorkspaceCatchAllRoute,
});

function WorkspaceCatchAllRoute() {
  const t = useTranslation();
  const workspace = useActiveWorkspace();

  return (
    <UnfinishedRouteState
      eyebrow={t("workspacePlaceholders.eyebrow")}
      title={t("workspacePlaceholders.catchAll.title")}
      description={t("workspacePlaceholders.catchAll.description")}
      icon={MapIcon}
      workspaceSlug={workspace.slug}
      backLabel={t("events.placeholder.backToEvents")}
    />
  );
}

function workspaceFallbackTitle(context: RouteShellResolverContext): string {
  return readWorkspaceShellData(context).name;
}

function workspaceFallbackBreadcrumbs(context: RouteShellResolverContext) {
  return [{ label: readWorkspaceShellData(context).name }];
}
