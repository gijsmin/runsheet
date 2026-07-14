import {
  createAttendeeInputSchema,
  normalizeAttendeeCustomFieldValue,
} from "@runsheet/validation";
import type {
  AttendeeCreatePayload,
  AttendeeUpdatePayload,
} from "@/sync/outbox-types";
import type { StoredCustomField } from "../attendee.types";

/** Raw form state; custom field values keyed by definition id. */
export type AttendeeFormValues = {
  name: string;
  email: string;
  guestlistId: string | null;
  eventDateIds: readonly string[];
  customFieldValues: Readonly<Record<string, unknown>>;
};

export type AttendeeFormErrors = Partial<
  Record<"name" | "email" | "guestlistId" | "eventDateIds", string>
> & { customFields?: Record<string, string> };

type ValidationResult =
  | { ok: true; values: ValidatedAttendeeForm }
  | { ok: false; errors: AttendeeFormErrors };

export type ValidatedAttendeeForm = {
  name: string;
  email: string | null;
  guestlistId: string;
  eventDateIds: readonly string[];
  customFieldValues: readonly { customFieldId: string; value: unknown }[];
};

const nameShape = createAttendeeInputSchema.shape.name;
const emailShape = createAttendeeInputSchema.shape.email;

/** Custom-field types the mobile app can render and validate. */
export const KNOWN_CUSTOM_FIELD_TYPES = new Set([
  "text",
  "long_text",
  "email",
  "phone",
  "number",
  "date",
  "select",
  "multi_select",
  "checkbox",
]);

export const isKnownCustomFieldType = (type: string): boolean =>
  KNOWN_CUSTOM_FIELD_TYPES.has(type.toLowerCase());

/** Option sets larger than this render in a sheet picker, not inline chips. */
export const pickerPresentation = (optionCount: number): "inline" | "sheet" =>
  optionCount > 6 ? "sheet" : "inline";

/**
 * Beyond these counts a wrapping chip grid costs more vertical space than the
 * form can spare, and stops being scannable. Guestlists are the tighter of the
 * two because each chip also carries a colour mark.
 */
export const INLINE_GUESTLIST_MAX = 4;
export const INLINE_DATE_MAX = 2;

const activeFieldsOf = (
  definitions: readonly StoredCustomField[],
): StoredCustomField[] =>
  definitions
    .filter((definition) => definition.status === "ACTIVE")
    .sort((a, b) => a.sortOrder - b.sortOrder);

type FieldOption = { value: string; label: string; sortOrder: number };

/** Options stored as JSON on the guestlist definition, defensively parsed. */
export const customFieldOptions = (
  definition: StoredCustomField,
): FieldOption[] => {
  if (!Array.isArray(definition.options)) return [];
  return definition.options.flatMap((option, index) => {
    if (typeof option === "string") {
      return [{ value: option, label: option, sortOrder: index }];
    }
    if (
      typeof option === "object" &&
      option !== null &&
      "value" in option &&
      typeof (option as { value: unknown }).value === "string"
    ) {
      const value = (option as { value: string; label?: string }).value;
      const label = (option as { value: string; label?: string }).label;
      return [{ value, label: label ?? value, sortOrder: index }];
    }
    return [];
  });
};

/**
 * Full client-side validation using the shared server rules: name/email via
 * the createAttendee schema shapes, custom field values via the package's
 * normalizer (lowercased type — GraphQL exposes uppercase enum names),
 * event dates required when the event has more than one date.
 */
export const validateAttendeeForm = (args: {
  values: AttendeeFormValues;
  customFields: readonly StoredCustomField[];
  eventDateCount: number;
}): ValidationResult => {
  const errors: AttendeeFormErrors = {};

  const name = nameShape.safeParse(args.values.name);
  if (!name.success) errors.name = "Enter a name (max 120 characters)";

  const trimmedEmail = args.values.email.trim();
  let email: string | null = null;
  if (trimmedEmail.length > 0) {
    const parsed = emailShape.safeParse(trimmedEmail);
    if (parsed.success && parsed.data !== undefined) {
      email = parsed.data;
    } else {
      errors.email = "Enter a valid email address";
    }
  }

  if (!args.values.guestlistId) errors.guestlistId = "Choose a guestlist";

  if (args.eventDateCount > 1 && args.values.eventDateIds.length === 0) {
    errors.eventDateIds = "Choose at least one event date";
  }

  const customFieldErrors: Record<string, string> = {};
  const normalizedValues: { customFieldId: string; value: unknown }[] = [];
  for (const definition of activeFieldsOf(args.customFields)) {
    // Unknown types render as an unsupported notice and never submit a value.
    if (!isKnownCustomFieldType(definition.type)) continue;
    const raw = args.values.customFieldValues[definition.id];
    const normalized = normalizeAttendeeCustomFieldValue({
      type: definition.type.toLowerCase() as Parameters<
        typeof normalizeAttendeeCustomFieldValue
      >[0]["type"],
      options: customFieldOptions(definition),
      required: definition.required,
      value: raw,
    });
    if (!normalized.ok) {
      customFieldErrors[definition.id] = normalized.message;
      continue;
    }
    if (normalized.value !== null || raw !== undefined) {
      normalizedValues.push({
        customFieldId: definition.id,
        value: normalized.value,
      });
    }
  }
  if (Object.keys(customFieldErrors).length > 0) {
    errors.customFields = customFieldErrors;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  if (!args.values.guestlistId) return { ok: false, errors };

  return {
    ok: true,
    values: {
      name: name.success ? name.data : args.values.name,
      email,
      guestlistId: args.values.guestlistId,
      eventDateIds: args.values.eventDateIds,
      customFieldValues: normalizedValues,
    },
  };
};

export const toCreatePayload = (
  form: ValidatedAttendeeForm,
): AttendeeCreatePayload => ({
  guestlistId: form.guestlistId,
  name: form.name,
  ...(form.email !== null ? { email: form.email } : {}),
  eventDateIds: form.eventDateIds,
  customFieldValues: form.customFieldValues,
});

/** Patch = only fields that differ from the loaded detail. */
export const toUpdatePatch = (
  form: ValidatedAttendeeForm,
  current: {
    name: string;
    email: string | null;
    guestlistId: string;
    eventDateIds: readonly string[];
    customFieldValues: ReadonlyMap<string, unknown>;
  },
): AttendeeUpdatePayload => {
  const patch: AttendeeUpdatePayload = {};
  if (form.name !== current.name) patch.name = form.name;
  if (form.email !== current.email) patch.email = form.email;
  if (form.guestlistId !== current.guestlistId) {
    patch.guestlistId = form.guestlistId;
  }
  const sameDates =
    form.eventDateIds.length === current.eventDateIds.length &&
    [...form.eventDateIds]
      .sort()
      .every((id, index) => id === [...current.eventDateIds].sort()[index]);
  if (!sameDates) patch.eventDateIds = form.eventDateIds;

  const changedValues = form.customFieldValues.filter(
    (value) =>
      JSON.stringify(
        current.customFieldValues.get(value.customFieldId) ?? null,
      ) !== JSON.stringify(value.value),
  );
  if (changedValues.length > 0) patch.customFieldValues = changedValues;

  return patch;
};

export const isEmptyPatch = (patch: AttendeeUpdatePayload): boolean =>
  Object.keys(patch).length === 0;
