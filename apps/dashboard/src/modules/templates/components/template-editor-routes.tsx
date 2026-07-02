import { getRouteApi } from "@tanstack/react-router";
import { TemplateEditorPage } from "@/modules/templates/components/template-editor-page";

const newTemplateRoute = getRouteApi(
  "/_app/$workspaceSlug/events/$eventSlug/templates/new",
);
const editTemplateRoute = getRouteApi(
  "/_app/$workspaceSlug/events/$eventSlug/templates/$templateId",
);

export const NewTemplateRoute = () => {
  const { type } = newTemplateRoute.useSearch();
  return <TemplateEditorPage initialType={type} />;
};

export const EditTemplateRoute = () => {
  const { templateId } = editTemplateRoute.useParams();
  return <TemplateEditorPage templateId={templateId} />;
};
