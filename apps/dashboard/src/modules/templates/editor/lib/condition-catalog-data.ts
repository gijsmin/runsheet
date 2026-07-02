import type {
  ConditionCustomField,
  ConditionValueOption,
} from "../registries/template-condition-catalog";

/** The custom-field slice the mapper reads off an EventItems guestlist. `type`
 *  is the GraphQL `CustomFieldType` enum; `options` is the raw JSON scalar. */
type CustomFieldInput = {
  id: string;
  key?: string | undefined;
  label: string;
  type: string;
  options: unknown;
};

type GuestlistInput = {
  customFields: readonly CustomFieldInput[];
};

/** A stored custom-field option record (`{ value, label, sortOrder? }`), as
 *  persisted in the JSON `options` column. Mirrors the guestlist form's parser. */
const isOptionRecord = (
  entry: unknown,
): entry is { value: string; label: string } =>
  typeof entry === "object" &&
  entry !== null &&
  typeof (entry as { value?: unknown }).value === "string" &&
  typeof (entry as { label?: unknown }).label === "string";

/** Parse the JSON `options` scalar into the catalog's `{ value, label }[]`,
 *  dropping anything malformed. Non-array (text fields, `null`) yields `[]`. */
const parseConditionOptions = (value: unknown): ConditionValueOption[] =>
  Array.isArray(value)
    ? value.filter(isOptionRecord).map(({ value, label }) => ({ value, label }))
    : [];

/**
 * Flatten the active custom fields across an event's guestlists into the
 * condition catalog's `customFields` shape. A field shared by several
 * guestlists is deduped by id (first occurrence wins). The query already
 * filters to active fields, so no status filtering happens here.
 */
export const toConditionCustomFields = (
  guestlists: readonly GuestlistInput[],
): ConditionCustomField[] => {
  const byId = new Map<string, ConditionCustomField>();
  for (const { customFields } of guestlists) {
    for (const field of customFields) {
      if (byId.has(field.id)) continue;
      byId.set(field.id, {
        id: field.id,
        key: field.key ?? field.id,
        label: field.label,
        type: field.type,
        options: parseConditionOptions(field.options),
      });
    }
  }
  return [...byId.values()];
};
