import type { TemplateRecord } from "../api/use-template-mutations";

export type TemplateFilter = "active" | "archived" | "all";

export const TEMPLATE_FILTER_VALUES: readonly TemplateFilter[] = [
  "active",
  "archived",
  "all",
];

export type TemplateDetailMode =
  | { kind: "empty" }
  | { kind: "create" }
  | { kind: "edit"; template: TemplateRecord }
  | { kind: "not-found" };

export type PendingTemplateAction =
  | { kind: "select"; templateId: string }
  | { kind: "create" }
  | { kind: "close" }
  | { kind: "archive"; templateId: string }
  | { kind: "restore"; templateId: string };
