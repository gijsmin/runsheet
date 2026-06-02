import { normalizeAttendeeCustomFieldValue } from "@runsheet/validation";
import {
  type CustomFieldValueEntry,
  coerceFieldValue,
  type FieldValue,
  type FieldValueState,
  parseFieldOptions,
  toCustomFieldType,
} from "@/modules/attendees/lib/attendee-form-model/field-types";
import {
  type AttendeeFieldErrorKey,
  coerceForValidation,
  errorKeyForCode,
} from "@/modules/attendees/lib/attendee-form-model/field-values";
import type { AutosaveDecision } from "@/modules/attendees/lib/attendee-form-model/identity";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

const isEmptyEntryValue = (value: FieldValue): boolean =>
  value === null ||
  (Array.isArray(value) && value.length === 0) ||
  (typeof value === "string" && value.trim().length === 0);

const valuesEqual = (a: FieldValue, b: FieldValue): boolean => {
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((entry, index) => entry === b[index]);
  }
  return a === b;
};

/**
 * Structural equality between two value-entry sets, treating empty entries
 * (`null`, `""`, `[]`) as absent so "no value" equals "field omitted". This
 * keeps the edit form from sending a no-op value update (and a spurious
 * `attendee.custom_field_value_updated` activity) when nothing changed.
 */
export const customFieldValuesEqual = (
  a: readonly CustomFieldValueEntry[],
  b: readonly CustomFieldValueEntry[],
): boolean => {
  const present = (entries: readonly CustomFieldValueEntry[]) =>
    new Map(
      entries
        .filter((entry) => !isEmptyEntryValue(entry.value))
        .map((entry) => [entry.customFieldId, entry.value]),
    );
  const left = present(a);
  const right = present(b);
  if (left.size !== right.size) return false;
  for (const [id, value] of left) {
    const other = right.get(id);
    if (other === undefined || !valuesEqual(value, other)) return false;
  }
  return true;
};

/** A custom-field save decision also reports siblings whose value is invalid. */
export type CustomFieldSaveDecision = AutosaveDecision<
  CustomFieldValueEntry[],
  AttendeeFieldErrorKey
> & {
  /** ACTIVE fields (other than the committed one) that failed validation. */
  invalidFieldIds: string[];
};

/**
 * Validates the COMMITTED custom field in isolation (so an in-progress invalid
 * edit on one field never blocks autosaving another) and, when it is valid and
 * changed, builds the FULL value-set replacement that `setAttendeeCustomFieldValues`
 * expects. Any OTHER active field that currently fails validation keeps its
 * stored value in the payload (so a half-typed sibling is preserved, not
 * dropped) and is reported back in `invalidFieldIds`.
 */
export const getCustomFieldSaveDecision = (
  committedField: CustomFieldRecord,
  activeFields: readonly CustomFieldRecord[],
  state: FieldValueState,
  storedEntries: readonly CustomFieldValueEntry[],
): CustomFieldSaveDecision => {
  const committed = normalizeAttendeeCustomFieldValue({
    type: toCustomFieldType(committedField.type),
    options: parseFieldOptions(committedField.options),
    required: committedField.required,
    value: coerceForValidation(
      committedField.type,
      state[committedField.id] ?? null,
    ),
  });
  if (!committed.ok) {
    return {
      kind: "invalid",
      errorKey: errorKeyForCode(committed.code),
      invalidFieldIds: [],
    };
  }

  const storedById = new Map(
    storedEntries.map((entry) => [entry.customFieldId, entry.value]),
  );
  const entries: CustomFieldValueEntry[] = [];
  const invalidFieldIds: string[] = [];

  for (const field of activeFields) {
    if (field.id === committedField.id) {
      entries.push({ customFieldId: field.id, value: committed.value });
      continue;
    }
    const sibling = normalizeAttendeeCustomFieldValue({
      type: toCustomFieldType(field.type),
      options: parseFieldOptions(field.options),
      required: field.required,
      value: coerceForValidation(field.type, state[field.id] ?? null),
    });
    if (sibling.ok) {
      entries.push({ customFieldId: field.id, value: sibling.value });
    } else {
      // Preserve the half-typed sibling's last stored value; it keeps its error.
      invalidFieldIds.push(field.id);
      entries.push({
        customFieldId: field.id,
        value: coerceFieldValue(storedById.get(field.id) ?? null),
      });
    }
  }

  if (customFieldValuesEqual(storedEntries, entries)) {
    return { kind: "noop", invalidFieldIds };
  }
  return { kind: "save", input: entries, invalidFieldIds };
};
