import type { TemplateRecord } from "../api/use-template-mutations";
import type {
  PendingTemplateAction,
  TemplateDetailMode,
  TemplateFilter,
} from "../components/types";
import type { TemplateRouteState } from "./template-route-state";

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

export const getTemplateDetailMode = (args: {
  routeState: TemplateRouteState;
  selectedTemplate: TemplateRecord | null;
  fetching: boolean;
  templateCount: number;
}): TemplateDetailMode => {
  if (args.routeState.kind === "create") return { kind: "create" };
  if (args.selectedTemplate) {
    return { kind: "edit", template: args.selectedTemplate };
  }
  if (args.routeState.kind === "edit") {
    return args.fetching && args.templateCount === 0
      ? { kind: "empty" }
      : { kind: "not-found" };
  }
  return { kind: "empty" };
};

export const templateActionWouldDiscard = (args: {
  dirty: boolean;
  routeState: TemplateRouteState;
  action: PendingTemplateAction;
}): boolean => {
  if (!args.dirty) return false;
  if (args.action.kind === "select") {
    return (
      args.routeState.kind === "create" ||
      (args.routeState.kind === "edit" &&
        args.action.templateId !== args.routeState.templateId)
    );
  }
  if (args.action.kind === "create") return true;
  if (args.action.kind === "close") return true;
  return (
    args.routeState.kind === "edit" &&
    args.action.templateId === args.routeState.templateId
  );
};
