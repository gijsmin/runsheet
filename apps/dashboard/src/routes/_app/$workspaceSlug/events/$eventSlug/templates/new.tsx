import { translate } from "@runsheet/i18n";
import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";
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
  component: lazyRouteComponent(
    () => import("@/modules/templates/components/template-editor-routes"),
    "NewTemplateRoute",
  ),
});
