import { translate } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { TemplateEditorPage } from "@/modules/templates/components/template-editor-page";
import {
  isTemplateType,
  type TemplateType,
} from "@/modules/templates/components/types";

type NewTemplateSearch = { type?: TemplateType };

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
  validateSearch: (search: Record<string, unknown>): NewTemplateSearch =>
    isTemplateType(search.type) ? { type: search.type } : {},
  component: NewTemplateRoute,
});

function NewTemplateRoute() {
  const { type } = Route.useSearch();
  return <TemplateEditorPage initialType={type} />;
}
