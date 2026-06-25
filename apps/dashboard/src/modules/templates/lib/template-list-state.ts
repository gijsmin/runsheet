import type { TemplateRecord } from "../api/use-template-mutations";
import type {
  TemplateEditorMode,
  TemplateFilter,
  TemplateListRow,
  TemplateTypeFilter,
} from "../components/types";
import { deriveTemplateUsedBy } from "./template-used-by";

/** Filters templates by status tab + type facet + free-text search (name and
 *  description). */
export const filterTemplates = (
  templates: readonly TemplateRecord[],
  statusFilter: TemplateFilter,
  typeFilter: TemplateTypeFilter,
  search: string,
): TemplateRecord[] => {
  const query = search.trim().toLowerCase();
  return templates.filter((template) => {
    if (statusFilter === "active" && template.status !== "ACTIVE") return false;
    if (statusFilter === "archived" && template.status !== "ARCHIVED") {
      return false;
    }
    if (typeFilter !== "all" && template.type !== typeFilter) return false;
    if (!query) return true;
    return (
      template.name.toLowerCase().includes(query) ||
      (template.description?.toLowerCase().includes(query) ?? false)
    );
  });
};

/** Status-tab counts from the FULL list (facet counts stay stable as filters
 *  change). */
export const getTemplateStatusCounts = (
  templates: readonly TemplateRecord[],
): Record<TemplateFilter, number> => {
  let active = 0;
  let archived = 0;
  for (const template of templates) {
    if (template.status === "ARCHIVED") archived += 1;
    else active += 1;
  }
  return { active, archived };
};

/** Type-filter counts from the FULL list, keyed by type plus `all`. */
export const getTemplateTypeCounts = (
  templates: readonly TemplateRecord[],
): Record<TemplateTypeFilter, number> => {
  const counts: Record<TemplateTypeFilter, number> = {
    all: templates.length,
    ATTENDEE_EMAIL: 0,
    ORDER_EMAIL: 0,
    BRIEFING_PAGE: 0,
    ORDER_PAGE: 0,
  };
  for (const template of templates) counts[template.type] += 1;
  return counts;
};

/** Maps a GraphQL template record to the presentational list-row view model. */
export const toTemplateListRow = (
  template: TemplateRecord,
): TemplateListRow => ({
  id: template.id,
  name: template.name,
  description: template.description,
  type: template.type,
  status: template.status,
  usedBy: deriveTemplateUsedBy(template.referencedByCount),
  updatedAt: template.updatedAt,
});

/**
 * Resolves the full-page editor mode from the route + loaded data. `new` always
 * means create; an existing `templateId` resolves to the matching record, the
 * initial loading state, or not-found once the list has loaded without it.
 */
export const getTemplateEditorMode = (args: {
  isNew: boolean;
  template: TemplateRecord | null;
  fetching: boolean;
  templateCount: number;
}): TemplateEditorMode => {
  if (args.isNew) return { kind: "create" };
  if (args.template) return { kind: "edit", template: args.template };
  return args.fetching && args.templateCount === 0
    ? { kind: "loading" }
    : { kind: "not-found" };
};
