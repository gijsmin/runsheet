import { translate } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { TemplateListPage } from "@/modules/templates/components/template-list-page";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/events/$eventSlug/templates/{-$templateId}/{-$tab}",
)({
  staticData: {
    workspaceSection: "events",
    routeShell: {
      title: translate("templates.title"),
      surface: "workspace",
    },
  },
  component: EventTemplatesRoute,
});

function EventTemplatesRoute() {
  return <TemplateListPage />;
}
