export const TEMPLATE_LIST_ROUTE_PATH =
  "/$workspaceSlug/events/$eventSlug/templates/{-$templateId}/{-$tab}" as const;

export const TEMPLATE_NEW_RESERVED_ID = "new" as const;

export type TemplateRouteState =
  | { kind: "list" }
  | { kind: "create" }
  | { kind: "edit"; templateId: string };

export const parseTemplateRouteState = (input: {
  templateId?: string | undefined;
}): TemplateRouteState => {
  const templateId = input.templateId ? input.templateId : undefined;
  if (!templateId) return { kind: "list" };
  if (templateId === TEMPLATE_NEW_RESERVED_ID) return { kind: "create" };
  return { kind: "edit", templateId };
};
