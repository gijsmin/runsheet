import { translate } from "@runsheet/i18n";
import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/templates/$templateId",
)({
  staticData: {
    workspaceSection: "events",
    routeShell: {
      title: translate("templates.title"),
      surface: "workspace",
    },
  },
  component: lazyRouteComponent(
    () => import("@/modules/templates/components/template-editor-routes"),
    "EditTemplateRoute",
  ),
});
