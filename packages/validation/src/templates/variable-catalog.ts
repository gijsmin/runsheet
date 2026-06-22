import type { TemplateType } from "./enums";

/**
 * Whether a variable scope can be resolved by a shipped subsystem (`real`) or
 * is reserved for a consuming spec that has not shipped yet (`forward_seam`).
 * Forward-seam variables are authorable now but resolve to nothing until their
 * spec ships.
 */
export type VariableAvailability = "real" | "forward_seam";

export type VariableScope =
  | "event"
  | "guestlist"
  | "attendee"
  | "attendee.customField"
  | "credential"
  | "assignedItems"
  | "partner"
  | "order";

export type VariableCatalogEntry = {
  scope: VariableScope;
  /** A concrete key, or `"*"` for a scope whose keys are sourced per-event. */
  key: string;
  allowedTemplateTypes: readonly TemplateType[];
  availability: VariableAvailability;
};

const BRIEFING_AND_ATTENDEE_EMAIL: readonly TemplateType[] = [
  "briefing_page",
  "attendee_email",
];
const ORDER_TYPES: readonly TemplateType[] = ["order_page", "order_email"];
const ALL_TYPES: readonly TemplateType[] = [
  "briefing_page",
  "order_page",
  "attendee_email",
  "order_email",
];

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
    availability: "real",
  },
  {
    scope: "event",
    key: "date",
    allowedTemplateTypes: ALL_TYPES,
    availability: "real",
  },
  {
    scope: "event",
    key: "location",
    allowedTemplateTypes: ALL_TYPES,
    availability: "real",
  },
  {
    scope: "event",
    key: "contactEmail",
    allowedTemplateTypes: ALL_TYPES,
    availability: "real",
  },

  // Guestlist / attendee — briefing pages and attendee emails.
  {
    scope: "guestlist",
    key: "name",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
    availability: "real",
  },
  {
    scope: "guestlist",
    key: "callTime",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
    availability: "real",
  },
  {
    scope: "attendee",
    key: "firstName",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
    availability: "real",
  },
  {
    scope: "attendee",
    key: "lastName",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
    availability: "real",
  },
  {
    scope: "attendee",
    key: "fullName",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
    availability: "real",
  },
  {
    scope: "attendee",
    key: "email",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
    availability: "real",
  },
  // Custom fields are sourced per-event (key = field id); any key is allowed.
  {
    scope: "attendee.customField",
    key: "*",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
    availability: "real",
  },
  {
    scope: "credential",
    key: "name",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
    availability: "real",
  },
  {
    scope: "credential",
    key: "collectionPoint",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
    availability: "real",
  },
  {
    scope: "assignedItems",
    key: "count",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
    availability: "real",
  },

  // Partner — order surfaces (partners are shipped).
  {
    scope: "partner",
    key: "name",
    allowedTemplateTypes: ORDER_TYPES,
    availability: "real",
  },
  {
    scope: "partner",
    key: "contactName",
    allowedTemplateTypes: ORDER_TYPES,
    availability: "real",
  },
  {
    scope: "partner",
    key: "contactEmail",
    allowedTemplateTypes: ORDER_TYPES,
    availability: "real",
  },

  // Order — forward seam (orders not shipped).
  {
    scope: "order",
    key: "reference",
    allowedTemplateTypes: ORDER_TYPES,
    availability: "forward_seam",
  },
  {
    scope: "order",
    key: "total",
    allowedTemplateTypes: ORDER_TYPES,
    availability: "forward_seam",
  },
  {
    scope: "order",
    key: "deadline",
    allowedTemplateTypes: ORDER_TYPES,
    availability: "forward_seam",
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
