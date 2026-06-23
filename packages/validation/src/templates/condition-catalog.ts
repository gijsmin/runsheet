import type { ConditionValueKind } from "./conditional";
import type { TemplateType } from "./enums";

/**
 * Allow-list for `conditional_content` rules: which `source.field`s an author may
 * test, which operators each allows, and which operand kinds each operator
 * accepts. The single source of truth — the dashboard condition builder layers
 * labels/option lists on top; `content-validation` consumes it directly.
 *
 * v1 covers only the sources backed by real, queryable data on briefing pages
 * and attendee emails. Order/partner sources are intentionally absent (the
 * `conditional_content` block itself is not allowed on order templates).
 */

export type ConditionSource =
  | "attendee"
  | "attendee.customField"
  | "assignedItems"
  | "guestlist";

/** Allow-listed operators. `has_credential` is intentionally absent — in this
 *  product "credentials" are items with category `access`, so credential checks
 *  are expressed via assigned-item / item-category operators. */
export type ConditionOperator =
  | "equals"
  | "not_equals"
  | "includes"
  | "not_includes"
  | "exists"
  | "not_exists"
  | "has_assigned_item"
  | "does_not_have_assigned_item"
  | "has_any_assigned_item"
  | "has_all_assigned_items";

export type ConditionOperatorSpec = {
  operator: ConditionOperator;
  /** Operand kinds this operator accepts for this field. */
  valueKinds: readonly ConditionValueKind[];
};

export type ConditionFieldEntry = {
  source: ConditionSource;
  /** A concrete field key, or `"*"` for keys sourced per-event (custom fields). */
  field: string;
  allowedTemplateTypes: readonly TemplateType[];
  operators: readonly ConditionOperatorSpec[];
};

const BRIEFING_AND_ATTENDEE_EMAIL: readonly TemplateType[] = [
  "briefing_page",
  "attendee_email",
];

const equality = (
  ...valueKinds: ConditionValueKind[]
): ConditionOperatorSpec[] => [
  { operator: "equals", valueKinds },
  { operator: "not_equals", valueKinds },
];

export const TEMPLATE_CONDITION_CATALOG: readonly ConditionFieldEntry[] = [
  // Attendee lifecycle status / source — fixed enums.
  {
    source: "attendee",
    field: "status",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
    operators: equality("enum"),
  },
  {
    source: "attendee",
    field: "source",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
    operators: equality("enum"),
  },
  // Per-event custom fields (key = field id). Value kind depends on the field's
  // type, resolved by the editor; persisted validity just checks the operator
  // accepts the operand kind (text for text fields, enum for select options).
  {
    source: "attendee.customField",
    field: "*",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
    operators: [
      { operator: "equals", valueKinds: ["text", "enum"] },
      { operator: "not_equals", valueKinds: ["text", "enum"] },
      { operator: "includes", valueKinds: ["enum"] },
      { operator: "not_includes", valueKinds: ["enum"] },
      { operator: "exists", valueKinds: ["none"] },
      { operator: "not_exists", valueKinds: ["none"] },
    ],
  },
  // Assigned items — by specific item (id / id list) …
  {
    source: "assignedItems",
    field: "item",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
    operators: [
      { operator: "has_assigned_item", valueKinds: ["id"] },
      { operator: "does_not_have_assigned_item", valueKinds: ["id"] },
      { operator: "has_any_assigned_item", valueKinds: ["idList"] },
      { operator: "has_all_assigned_items", valueKinds: ["idList"] },
    ],
  },
  // … or by item category (covers the "has any access credential" case).
  {
    source: "assignedItems",
    field: "category",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
    operators: [{ operator: "has_any_assigned_item", valueKinds: ["enum"] }],
  },
  // The attendee's guestlist, referenced by id (stable; "Artists" is the label).
  {
    source: "guestlist",
    field: "id",
    allowedTemplateTypes: BRIEFING_AND_ATTENDEE_EMAIL,
    operators: equality("id"),
  },
];

/** Sources whose field keys are sourced per-event rather than enumerated here. */
const DYNAMIC_KEY_SOURCES: ReadonlySet<string> = new Set([
  "attendee.customField",
]);

/** Condition fields permitted for a template type (drives the builder). */
export const listConditionFieldsForType = (
  templateType: TemplateType,
): ConditionFieldEntry[] =>
  TEMPLATE_CONDITION_CATALOG.filter((entry) =>
    entry.allowedTemplateTypes.includes(templateType),
  );

/** The catalog entry for a `source.field`, if allowed for the template type. */
export const getConditionFieldEntry = (
  source: string,
  field: string,
  templateType: TemplateType,
): ConditionFieldEntry | undefined =>
  TEMPLATE_CONDITION_CATALOG.find((entry) => {
    if (!entry.allowedTemplateTypes.includes(templateType)) return false;
    if (entry.source !== source) return false;
    if (DYNAMIC_KEY_SOURCES.has(entry.source)) return field.length > 0;
    return entry.field === field;
  });

/** The operator spec for an operator on a field entry, if allowed. */
export const getConditionOperatorSpec = (
  entry: ConditionFieldEntry,
  operator: string,
): ConditionOperatorSpec | undefined =>
  entry.operators.find((spec) => spec.operator === operator);
