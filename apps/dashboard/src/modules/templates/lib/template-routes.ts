/** Typed `to` targets for the page-based templates routes (list / new / edit / assignments). */
export const TEMPLATES_INDEX_TO =
  "/$workspaceSlug/events/$eventSlug/templates" as const;

export const TEMPLATE_NEW_TO =
  "/$workspaceSlug/events/$eventSlug/templates/new" as const;

export const TEMPLATE_EDIT_TO =
  "/$workspaceSlug/events/$eventSlug/templates/$templateId" as const;

export const TEMPLATE_ASSIGNMENTS_TO =
  "/$workspaceSlug/events/$eventSlug/templates/assignments" as const;

/** Concrete templates-list path for a router-free `href` (e.g. a topbar breadcrumb). */
export const buildTemplatesPath = (
  workspaceSlug: string,
  eventSlug: string,
): string =>
  `/${encodeURIComponent(workspaceSlug)}/events/${encodeURIComponent(eventSlug)}/templates`;
