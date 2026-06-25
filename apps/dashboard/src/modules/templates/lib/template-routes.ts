/** Typed `to` targets for the page-based templates routes (list / new / edit). */
export const TEMPLATES_INDEX_TO =
  "/$workspaceSlug/events/$eventSlug/templates" as const;

export const TEMPLATE_NEW_TO =
  "/$workspaceSlug/events/$eventSlug/templates/new" as const;

export const TEMPLATE_EDIT_TO =
  "/$workspaceSlug/events/$eventSlug/templates/$templateId" as const;
