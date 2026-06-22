import { translate } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { TemplateEditorPage } from "@/modules/templates/components/template-editor-page";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/templates/new",
)({
  staticData: {
    workspaceSection: "events",
    routeShell: {
      title: translate("templates.detail.newTitle"),
      surface: "workspace",
    },
  },
  component: NewTemplateRoute,
});

function NewTemplateRoute() {
  return <TemplateEditorPage />;
}
