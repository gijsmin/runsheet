import type { TemplateRecord } from "../api/use-template-mutations";
import type { UsedByDescriptor } from "../lib/template-used-by";

/** Type/status unions derived from the list fragment so they track the GraphQL
 *  schema without a second source of truth. */
export type TemplateType = TemplateRecord["type"];
export type TemplateStatus = TemplateRecord["status"];

/** The four template types, in create/display order. */
export const TEMPLATE_TYPES: readonly TemplateType[] = [
  "ATTENDEE_EMAIL",
  "ORDER_EMAIL",
  "BRIEFING_PAGE",
  "ORDER_PAGE",
];

/** Narrows an unknown (e.g. a URL search param) to a TemplateType. */
export const isTemplateType = (value: unknown): value is TemplateType =>
  typeof value === "string" &&
  (TEMPLATE_TYPES as readonly string[]).includes(value);

/** Status facet filter (the segmented switcher). Active by default. */
export type TemplateFilter = "active" | "archived";

/** Type facet filter: a specific template type, or all of them. */
export type TemplateTypeFilter = "all" | TemplateType;

/** Presentational row model the list view consumes. Derived in the container so
 *  the view never touches GraphQL types or urql. */
export type TemplateListRow = {
  id: string;
  name: string;
  description: string | null;
  type: TemplateType;
  status: TemplateStatus;
  usedBy: UsedByDescriptor;
  updatedAt: string;
};

/** Resolved mode for the full-page template editor (create / loading / edit / not-found). */
export type TemplateEditorMode =
  | { kind: "create" }
  | { kind: "loading" }
  | { kind: "edit"; template: TemplateRecord }
  | { kind: "not-found" };
