import type { TemplateType } from "./enums";
import { ALL_TYPES, BRIEFING_AND_ATTENDEE_EMAIL } from "./template-type-sets";

export type VariableScope =
  | "event"
  | "guestlist"
  | "attendee"
  | "attendee.customField"
  | "credential"
  | "assignedItems"
  | "order"
  | "partner";

/** The order-context template types (spec 0032). */
const ORDER_TYPES: readonly TemplateType[] = ["order_page", "order_email"];

export type VariableCatalogEntry = {
  scope: VariableScope;
  /** A concrete key, or `"*"` for a scope whose keys are sourced per-event. */
  key: string;
  allowedTemplateTypes: readonly TemplateType[];
};

/**
 * The single source of truth for which variables each template type allows.
 * The dashboard variable picker layers presentation (labels/icons/samples) on
 * top of this; the backend validator consumes it directly.
 */
export const TEMPLATE_VARIABLE_CATALOG: readonly VariableCatalogEntry[] = [
  // Event — available to every type.
  {
    scope: "event",
    key: "name",
    allowedTemplateTypes: ALL_TYPES,
  },
  {
    scope: "event",
    key: "date",
    allowedTemplateTypes: ALL_TYPES,
  },
  {
    scope: "event",
    key: "location",
    allowedTemplateTypes: ALL_TYPES,
  },
  {
    scope: "event",
    key: "contactEmail",
    allowedTemplateTypes: ALL_TYPES,
  },

  // Guestlist / attendee — briefing pages and attendee emails.
  {
    scope: "guestlist",
    key: "name",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
  },
  {
    scope: "guestlist",
    key: "callTime",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
  },
  {
    scope: "attendee",
    key: "firstName",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
  },
  {
    scope: "attendee",
    key: "lastName",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
  },
  {
    scope: "attendee",
    key: "fullName",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
  },
  {
    scope: "attendee",
    key: "email",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
  },
  // Order / partner — order pages and order emails only (spec 0032). Values
  // are order/partner/event basics; never attendee PII.
  {
    scope: "order",
    key: "displayCode",
    allowedTemplateTypes: ORDER_TYPES,
  },
  {
    scope: "order",
    key: "deadline",
    allowedTemplateTypes: ORDER_TYPES,
  },
  {
    scope: "partner",
    key: "name",
    allowedTemplateTypes: ORDER_TYPES,
  },

  // Custom fields are sourced per-event (key = field id); any key is allowed.
  {
    scope: "attendee.customField",
    key: "*",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
  },
  {
    scope: "credential",
    key: "name",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
  },
  {
    scope: "credential",
    key: "collectionPoint",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
  },
  {
    scope: "assignedItems",
    key: "count",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
  },
  {
    scope: "assignedItems",
    key: "list",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
  },
];

/** Scopes whose keys are sourced per-event rather than enumerated here. */
const DYNAMIC_KEY_SCOPES: ReadonlySet<string> = new Set([
  "attendee.customField",
]);

/** Lists the variable catalog entries permitted for a given template type. */
export const listVariablesForType = (
  templateType: TemplateType,
): VariableCatalogEntry[] =>
  TEMPLATE_VARIABLE_CATALOG.filter((entry) =>
    entry.allowedTemplateTypes.includes(templateType),
  );

/** True when a `{scope,key}` variable reference is allowed for the type. */
export const isVariableAllowedForType = (
  scope: string,
  key: string,
  templateType: TemplateType,
): boolean =>
  TEMPLATE_VARIABLE_CATALOG.some((entry) => {
    if (!entry.allowedTemplateTypes.includes(templateType)) return false;
    if (entry.scope !== scope) return false;
    if (DYNAMIC_KEY_SCOPES.has(entry.scope)) return key.length > 0;
    return entry.key === key;
  });
