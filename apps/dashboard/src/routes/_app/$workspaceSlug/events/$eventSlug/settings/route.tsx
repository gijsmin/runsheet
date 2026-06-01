import { translate } from "@runsheet/i18n";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { readEventShellData } from "@/components/shell/route-shell/resolver";
import type {
  RouteShellCrumb,
  RouteShellResolverContext,
} from "@/components/shell/route-shell/types";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/settings",
)({
  staticData: {
    workspaceSection: "events",
    routeShell: {
      title: translate("events.shell.nav.settings"),
      breadcrumbs: settingsBreadcrumbs,
    },
  },
  component: EventSettingsLayoutRoute,
});

function EventSettingsLayoutRoute() {
  return <Outlet />;
}

function settingsBreadcrumbs(
  context: RouteShellResolverContext,
): RouteShellCrumb[] {
  const event = readEventShellData(context);
  return [
    { label: event.name },
    { label: translate("events.shell.nav.settings") },
  ];
}
