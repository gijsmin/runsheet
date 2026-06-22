import type { TemplateRecord } from "../api/use-template-mutations";

export type TemplateFilter = "active" | "archived" | "all";

export const TEMPLATE_FILTER_VALUES: readonly TemplateFilter[] = [
  "active",
  "archived",
  "all",
];

/** Resolved mode for the full-page template editor (create / loading / edit / not-found). */
export type TemplateEditorMode =
  | { kind: "create" }
  | { kind: "loading" }
  | { kind: "edit"; template: TemplateRecord }
  | { kind: "not-found" };
