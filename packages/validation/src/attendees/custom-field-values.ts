import { z } from "zod";
import type { CustomFieldOption, CustomFieldType } from "../guestlists";

const CUSTOM_FIELD_VALUES_MAX_LENGTH = 250;

/**
 * A single attendee custom-field value entry. The per-field-type validation is
 * deferred to `normalizeAttendeeCustomFieldValue`, which the resolver runs
 * against the attendee's active guestlist fields; here the payload is opaque.
 */
export const attendeeCustomFieldValueEntrySchema = z.object({
  customFieldId: z.uuid(),
  value: z.unknown().nullable(),
});

export type AttendeeCustomFieldValueEntry = z.infer<
  typeof attendeeCustomFieldValueEntrySchema
>;

export const attendeeCustomFieldValuesSchema = z
  .array(attendeeCustomFieldValueEntrySchema)
  .max(CUSTOM_FIELD_VALUES_MAX_LENGTH)
  .superRefine((entries, ctx) => {
    const seen = new Set<string>();
    for (let index = 0; index < entries.length; index++) {
      const id = entries[index]?.customFieldId;
      if (!id) continue;
      if (seen.has(id)) {
        ctx.addIssue({
          code: "custom",
          path: [index, "customFieldId"],
          message: "Custom field ids must be unique",
        });
      }
      seen.add(id);
    }
  });

/**
 * Input for `setAttendeeCustomFieldValues`: a full desired set of value entries
 * for the attendee. An empty array clears all values; the resolver diffs against
 * stored values and validates each against the active guestlist fields.
 */
export const setAttendeeCustomFieldValuesInputSchema = z
  .object({
    values: attendeeCustomFieldValuesSchema,
  })
  .strict();

export type SetAttendeeCustomFieldValuesInput = z.infer<
  typeof setAttendeeCustomFieldValuesInputSchema
>;

/** Normalized attendee custom-field value shape, mirroring stored jsonb. */
export type NormalizedAttendeeCustomFieldValue =
  | string
  | number
  | boolean
  | string[]
  | null;

/** Error codes returned by {@link normalizeAttendeeCustomFieldValue}. */
export type AttendeeCustomFieldValueErrorCode =
  | "REQUIRED"
  | "INVALID_TYPE"
  | "INVALID_OPTION";

export type AttendeeCustomFieldValueResult =
  | { ok: true; value: NormalizedAttendeeCustomFieldValue }
  | { ok: false; code: AttendeeCustomFieldValueErrorCode; message: string };

/**
 * Validates an attendee-entered value for a custom field, reusing the 0026
 * per-field-type rules but enforcing `required` for attendee input.
 *
 * This is intentionally separate from `normalizeCustomFieldDefaultValue`, which
 * validates a field *definition's* default value and treats empty as valid.
 * Empty values here clear an optional field and fail a required one. `checkbox`
 * requires an explicit boolean (an explicit `false` satisfies `required`).
 */
export const normalizeAttendeeCustomFieldValue = (args: {
  type: CustomFieldType;
  options: readonly CustomFieldOption[];
  required: boolean;
  value: unknown;
}): AttendeeCustomFieldValueResult => {
  const { type, options, required, value } = args;

  if (isEmptyAttendeeValue(value)) {
    if (required) {
      return { ok: false, code: "REQUIRED", message: "This field is required" };
    }
    return { ok: true, value: null };
  }

  switch (type) {
    case "text":
    case "long_text":
    case "phone":
      return typeof value === "string"
        ? { ok: true, value: value.trim() }
        : { ok: false, code: "INVALID_TYPE", message: "Value must be text" };
    case "email": {
      if (typeof value !== "string") {
        return {
          ok: false,
          code: "INVALID_TYPE",
          message: "Value must be text",
        };
      }
      const normalized = value.trim().toLowerCase();
      return z.email().safeParse(normalized).success
        ? { ok: true, value: normalized }
        : {
            ok: false,
            code: "INVALID_TYPE",
            message: "Value must be an email",
          };
    }
    case "number":
      return typeof value === "number" && Number.isFinite(value)
        ? { ok: true, value }
        : {
            ok: false,
            code: "INVALID_TYPE",
            message: "Value must be a number",
          };
    case "date":
      return typeof value === "string" && isValidIsoDateOnly(value)
        ? { ok: true, value }
        : {
            ok: false,
            code: "INVALID_TYPE",
            message: "Value must be a YYYY-MM-DD date",
          };
    case "checkbox":
      return typeof value === "boolean"
        ? { ok: true, value }
        : {
            ok: false,
            code: "INVALID_TYPE",
            message: "Value must be true or false",
          };
    case "select": {
      const allowed = new Set(options.map((option) => option.value));
      return typeof value === "string" && allowed.has(value)
        ? { ok: true, value }
        : {
            ok: false,
            code: "INVALID_OPTION",
            message: "Value must match an option",
          };
    }
    case "multi_select": {
      if (
        !Array.isArray(value) ||
        !value.every((entry) => typeof entry === "string")
      ) {
        return {
          ok: false,
          code: "INVALID_TYPE",
          message: "Values must be a list of options",
        };
      }
      const allowed = new Set(options.map((option) => option.value));
      if (!value.every((entry) => allowed.has(entry))) {
        return {
          ok: false,
          code: "INVALID_OPTION",
          message: "Values must match available options",
        };
      }
      return { ok: true, value: Array.from(new Set(value)) };
    }
  }
};

const isEmptyAttendeeValue = (value: unknown): boolean => {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  return false;
};

const isValidIsoDateOnly = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
};
