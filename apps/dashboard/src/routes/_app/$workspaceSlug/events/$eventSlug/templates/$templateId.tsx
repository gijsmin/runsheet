import { translate } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { TemplateEditorPage } from "@/modules/templates/components/template-editor-page";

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
  component: EditTemplateRoute,
});

function EditTemplateRoute() {
  const { templateId } = Route.useParams();
  return <TemplateEditorPage templateId={templateId} />;
}
