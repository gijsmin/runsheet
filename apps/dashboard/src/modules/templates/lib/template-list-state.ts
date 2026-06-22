import type { TemplateRecord } from "../api/use-template-mutations";
import type { TemplateEditorMode, TemplateFilter } from "../components/types";

/** Filters templates by status filter + free-text search (name/type). */
export const filterTemplates = (
  templates: readonly TemplateRecord[],
  filter: TemplateFilter,
  search: string,
): TemplateRecord[] => {
  const query = search.trim().toLowerCase();
  return templates.filter((template) => {
    if (filter === "active" && template.status !== "ACTIVE") return false;
    if (filter === "archived" && template.status !== "ARCHIVED") return false;
    if (!query) return true;
    return (
      template.name.toLowerCase().includes(query) ||
      template.type.toLowerCase().includes(query)
    );
  });
};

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
