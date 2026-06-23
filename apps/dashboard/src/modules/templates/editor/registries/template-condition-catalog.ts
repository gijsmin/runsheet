import type { TranslationKey } from "@runsheet/i18n";
import {
  type ConditionOperator,
  type ConditionSource,
  type ConditionValueKind,
  listConditionFieldsForType,
  type TemplateType,
} from "@runsheet/validation";

/**
 * Editor-side condition catalog. Mirrors `template-variable-catalog`: the
 * validation package owns the allow-list (`condition-catalog.ts`); here we
 * resolve it into i18n-labelled, option-populated field descriptors the builder
 * renders directly. The catalog is built from EVENT METADATA only (items,
 * item categories, guestlists, guestlist custom fields) — never attendee rows —
 * and conditions store references, never resolved truth.
 */

type Translate = (key: TranslationKey) => string;

/** A selectable value for an enum/id/idList operand. */
export type ConditionValueOption = { value: string; label: string };

/** One operator offered for a field, with the operand kind it commits. */
export type ConditionOperatorOption = {
  operator: ConditionOperator;
  label: string;
  valueKind: ConditionValueKind;
};

/** A concrete, resolved field the author can test (a static field or one custom
 *  field), with its allowed operators and any option list. */
export type ConditionFieldOption = {
  source: ConditionSource;
  /** Concrete key: `status`/`source`/`item`/`category`/`id`, or a custom-field id. */
  field: string;
  label: string;
  operators: ConditionOperatorOption[];
  /** Options for enum/id/idList kinds; empty for `text`/`none`. */
  valueOptions: ConditionValueOption[];
};

export type ConditionSourceGroup = {
  source: ConditionSource;
  label: string;
  fields: ConditionFieldOption[];
};

/** A guestlist custom field, already option-parsed by the caller. */
export type ConditionCustomField = {
  id: string;
  label: string;
  /** GraphQL `CustomFieldType` (e.g. `TEXT`, `SELECT`, `MULTI_SELECT`, `CHECKBOX`). */
  type: string;
  options: ConditionValueOption[];
};

/**
 * Event metadata the builder turns into option lists. The route page maps the
 * existing EventItems query into this shape (deduping categories, flattening
 * guestlist custom fields); stories pass a deterministic mock. No fetch happens
 * in the editor core.
 */
export type ConditionCatalogData = {
  items: { id: string; name: string }[];
  itemCategories: ConditionValueOption[];
  guestlists: { id: string; name: string }[];
  customFields: ConditionCustomField[];
};

export const EMPTY_CONDITION_DATA: ConditionCatalogData = {
  items: [],
  itemCategories: [],
  guestlists: [],
  customFields: [],
};

/** Attendee lifecycle status — the GraphQL `AttendeeStatus` enum values, which
 *  are what a future renderer compares against (labels reuse the attendees i18n). */
const ATTENDEE_STATUS_VALUES = ["PENDING", "APPROVED", "DECLINED"] as const;
/** Attendee origin — the GraphQL `AttendeeSource` enum values. */
const ATTENDEE_SOURCE_VALUES = ["INTERNAL", "ORDER_PORTAL"] as const;

/** Custom-field types whose values are free text (no option list). */
const TEXT_LIKE_CUSTOM_FIELD_TYPES: ReadonlySet<string> = new Set([
  "TEXT",
  "LONG_TEXT",
  "EMAIL",
  "PHONE",
  "NUMBER",
  "DATE",
]);

const SOURCE_LABEL_KEY: Record<ConditionSource, TranslationKey> = {
  attendee: "templates.conditions.sources.attendee",
  "attendee.customField": "templates.conditions.sources.customField",
  assignedItems: "templates.conditions.sources.assignedItems",
  guestlist: "templates.conditions.sources.guestlist",
};

/** Stable display order for the field-picker's source groups. */
const SOURCE_ORDER: ConditionSource[] = [
  "attendee",
  "attendee.customField",
  "assignedItems",
  "guestlist",
];

const OPERATOR_LABEL_KEY: Record<ConditionOperator, TranslationKey> = {
  equals: "templates.conditions.operators.equals",
  not_equals: "templates.conditions.operators.notEquals",
  includes: "templates.conditions.operators.includes",
  not_includes: "templates.conditions.operators.notIncludes",
  exists: "templates.conditions.operators.exists",
  not_exists: "templates.conditions.operators.notExists",
  has_assigned_item: "templates.conditions.operators.hasAssignedItem",
  does_not_have_assigned_item:
    "templates.conditions.operators.doesNotHaveAssignedItem",
  has_any_assigned_item: "templates.conditions.operators.hasAnyAssignedItem",
  has_all_assigned_items: "templates.conditions.operators.hasAllAssignedItems",
};

const STATIC_FIELD_LABEL_KEY: Record<string, TranslationKey> = {
  "attendee.status": "templates.conditions.fields.status",
  "attendee.source": "templates.conditions.fields.source",
  "assignedItems.item": "templates.conditions.fields.item",
  "assignedItems.category": "templates.conditions.fields.category",
  "guestlist.id": "templates.conditions.fields.guestlist",
};

const operatorOption = (
  operator: ConditionOperator,
  valueKind: ConditionValueKind,
  t: Translate,
): ConditionOperatorOption => ({
  operator,
  label: t(OPERATOR_LABEL_KEY[operator]),
  valueKind,
});

/** Operand options for a static (non-custom-field) field. */
const staticValueOptions = (
  source: ConditionSource,
  field: string,
  data: ConditionCatalogData,
  t: Translate,
): ConditionValueOption[] => {
  if (source === "attendee" && field === "status")
    return ATTENDEE_STATUS_VALUES.map((value) => ({
      value,
      label: t(`attendees.status.${value.toLowerCase()}` as TranslationKey),
    }));
  if (source === "attendee" && field === "source")
    return ATTENDEE_SOURCE_VALUES.map((value) => ({
      value,
      label: t(
        `templates.conditions.attendeeSource.${
          value === "ORDER_PORTAL" ? "orderPortal" : "internal"
        }` as TranslationKey,
      ),
    }));
  if (source === "assignedItems" && field === "item")
    return data.items.map((item) => ({ value: item.id, label: item.name }));
  if (source === "assignedItems" && field === "category")
    return data.itemCategories;
  if (source === "guestlist" && field === "id")
    return data.guestlists.map((list) => ({
      value: list.id,
      label: list.name,
    }));
  return [];
};

/**
 * Operators offered for a custom field, resolved from its type so the builder
 * never presents an operand the field can't supply. All are a subset of the
 * `attendee.customField` allow-list in the validation catalog.
 */
const customFieldOperators = (
  type: string,
  t: Translate,
): ConditionOperatorOption[] => {
  const exists: ConditionOperatorOption[] = [
    operatorOption("exists", "none", t),
    operatorOption("not_exists", "none", t),
  ];
  if (type === "SELECT")
    return [
      operatorOption("equals", "enum", t),
      operatorOption("not_equals", "enum", t),
      ...exists,
    ];
  if (type === "MULTI_SELECT")
    return [
      operatorOption("includes", "enum", t),
      operatorOption("not_includes", "enum", t),
      ...exists,
    ];
  if (type === "CHECKBOX") return [operatorOption("equals", "enum", t)];
  if (TEXT_LIKE_CUSTOM_FIELD_TYPES.has(type))
    return [
      operatorOption("equals", "text", t),
      operatorOption("not_equals", "text", t),
      ...exists,
    ];
  return [];
};

/** Operand options for a custom field (its own options, or checkbox true/false). */
const customFieldValueOptions = (
  field: ConditionCustomField,
  t: Translate,
): ConditionValueOption[] => {
  if (field.type === "CHECKBOX")
    return [
      { value: "true", label: t("templates.conditions.checkbox.checked") },
      { value: "false", label: t("templates.conditions.checkbox.unchecked") },
    ];
  return field.options;
};

/**
 * Type-scoped, i18n-resolved condition fields grouped by source. Custom-field
 * `*` entries expand into one field per event custom field; empty groups are
 * omitted so the picker never shows an unusable source.
 */
export const buildConditionCatalog = (
  templateType: TemplateType,
  data: ConditionCatalogData,
  t: Translate,
): ConditionSourceGroup[] => {
  const bySource = new Map<ConditionSource, ConditionFieldOption[]>();
  const add = (field: ConditionFieldOption) => {
    const existing = bySource.get(field.source);
    if (existing) existing.push(field);
    else bySource.set(field.source, [field]);
  };

  for (const entry of listConditionFieldsForType(templateType)) {
    if (entry.source === "attendee.customField" && entry.field === "*") {
      for (const customField of data.customFields) {
        const operators = customFieldOperators(customField.type, t);
        if (operators.length === 0) continue;
        add({
          source: "attendee.customField",
          field: customField.id,
          label: customField.label,
          operators,
          valueOptions: customFieldValueOptions(customField, t),
        });
      }
      continue;
    }
    add({
      source: entry.source,
      field: entry.field,
      label: t(
        STATIC_FIELD_LABEL_KEY[`${entry.source}.${entry.field}`] ??
          ("templates.conditions.fields.status" as TranslationKey),
      ),
      operators: entry.operators.map((spec) =>
        operatorOption(spec.operator, spec.valueKinds[0] ?? "none", t),
      ),
      valueOptions: staticValueOptions(entry.source, entry.field, data, t),
    });
  }

  return SOURCE_ORDER.filter((source) => bySource.has(source)).map(
    (source) => ({
      source,
      label: t(SOURCE_LABEL_KEY[source]),
      fields: bySource.get(source) ?? [],
    }),
  );
};

/** The resolved field for a stored `source.field`, if still in the catalog. */
export const findConditionField = (
  catalog: ConditionSourceGroup[],
  source: string,
  field: string,
): ConditionFieldOption | undefined => {
  for (const group of catalog) {
    const match = group.fields.find(
      (entry) => entry.source === source && entry.field === field,
    );
    if (match) return match;
  }
  return undefined;
};

/** The resolved operator for a field, if still allowed. */
export const findConditionOperator = (
  field: ConditionFieldOption | undefined,
  operator: string,
): ConditionOperatorOption | undefined =>
  field?.operators.find((entry) => entry.operator === operator);
