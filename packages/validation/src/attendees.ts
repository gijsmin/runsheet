import { z } from "zod";
import type { CustomFieldOption, CustomFieldType } from "./guestlists";

/**
 * Attendee input schemas and pure attendee helpers for `@runsheet/validation`.
 *
 * This module is import-safe for both the API and the dashboard: it depends only
 * on `zod` and sibling validation modules, never on `apps/api`. The 0029 slice is
 * internal-only, so no input here accepts `source`, `status`, `displayNumber`, or
 * any order/portal field — those are server-allocated or out of scope.
 */

const ATTENDEE_NAME_MAX_LENGTH = 120;
const NOTE_BODY_MAX_LENGTH = 4000;
const CUSTOM_FIELD_VALUES_MAX_LENGTH = 250;
const ASSIGN_ITEM_QUANTITY_MAX = 250;

/** Trimmed, lowercased email; format-validated. Used wherever attendee email is present. */
const attendeeEmailSchema = z.string().trim().toLowerCase().pipe(z.email());

/** Required attendee name: trimmed, 1..120 chars. */
export const attendeeNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(ATTENDEE_NAME_MAX_LENGTH);

/** Note body: trimmed, 1..4000 chars. */
export const attendeeNoteBodySchema = z
  .string()
  .trim()
  .min(1)
  .max(NOTE_BODY_MAX_LENGTH);

/** Stable relation-type keys accepted by the API and shown in the dashboard picker. */
export const attendeeRelationTypeKeys = [
  "artist",
  "manager",
  "plus_one",
  "assistant",
  "driver",
  "parent_guardian",
  "group_lead",
  "entourage_member",
  "interpreter",
  "speaker_contact",
  "sponsor_contact",
  "crew_lead",
  "security_contact",
  "press_contact",
  "vip_host",
] as const;

export type AttendeeRelationType = (typeof attendeeRelationTypeKeys)[number];

/**
 * Optional controlled relation type. Blank coerces to `null` (omitted stays
 * `undefined`); free-text labels are intentionally rejected.
 */
const relationTypeSchema = z
  .string()
  .trim()
  .transform((value, ctx): AttendeeRelationType | null => {
    if (value.length === 0) return null;
    if ((attendeeRelationTypeKeys as readonly string[]).includes(value)) {
      return value as AttendeeRelationType;
    }
    ctx.addIssue({
      code: "custom",
      message: "Invalid relation type",
    });
    return z.NEVER;
  })
  .nullable();

/**
 * A single attendee custom-field value entry. The per-field-type validation is
 * deferred to `normalizeAttendeeCustomFieldValue`, which the resolver runs
 * against the attendee's active guestlist fields; here the payload is opaque.
 */
const attendeeCustomFieldValueEntrySchema = z.object({
  customFieldId: z.uuid(),
  value: z.unknown().nullable(),
});

export type AttendeeCustomFieldValueEntry = z.infer<
  typeof attendeeCustomFieldValueEntrySchema
>;

const attendeeCustomFieldValuesSchema = z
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

/** Input for `createAttendee`. Source is always `internal` (never client-supplied). */
export const createAttendeeInputSchema = z
  .object({
    guestlistId: z.uuid(),
    name: attendeeNameSchema,
    email: attendeeEmailSchema.optional(),
    customFieldValues: attendeeCustomFieldValuesSchema.default([]),
  })
  .strict();

export type CreateAttendeeInput = z.infer<typeof createAttendeeInputSchema>;

const UPDATE_ATTENDEE_FIELD_KEYS = [
  "name",
  "email",
  "guestlistId",
  "customFieldValues",
] as const;

/**
 * Patch-style input for `updateAttendee`: omitted fields are left unchanged, at
 * least one field is required, and `email` is cleared with an explicit `null`.
 * `changeAttendeeGuestlist` has its own mutation, but a guestlist change is also
 * accepted here for the combined edit path.
 */
export const updateAttendeeInputSchema = z
  .object({
    name: attendeeNameSchema.optional(),
    email: attendeeEmailSchema.nullable().optional(),
    guestlistId: z.uuid().optional(),
    customFieldValues: attendeeCustomFieldValuesSchema.optional(),
  })
  .strict()
  .refine(
    (value) =>
      UPDATE_ATTENDEE_FIELD_KEYS.some((key) => value[key] !== undefined),
    { message: "Provide at least one field to update" },
  );

export type UpdateAttendeeInput = z.infer<typeof updateAttendeeInputSchema>;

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

/** Input for `addAttendeeNote`. */
export const addAttendeeNoteInputSchema = z
  .object({ body: attendeeNoteBodySchema })
  .strict();

export type AddAttendeeNoteInput = z.infer<typeof addAttendeeNoteInputSchema>;

/** Input for `updateAttendeeNote`. */
export const updateAttendeeNoteInputSchema = z
  .object({ body: attendeeNoteBodySchema })
  .strict();

export type UpdateAttendeeNoteInput = z.infer<
  typeof updateAttendeeNoteInputSchema
>;

/** Input for `addRelatedAttendee`. The same-event + self-link checks are resolver-side. */
export const addRelatedAttendeeInputSchema = z
  .object({
    relatedAttendeeId: z.uuid(),
    relationType: relationTypeSchema.optional(),
  })
  .strict();

export type AddRelatedAttendeeInput = z.infer<
  typeof addRelatedAttendeeInputSchema
>;

/**
 * Input for `assignItem`. One row is created per unit; `quantity` (>=1) expands
 * to N rows in the resolver. Status is server-set to `approved`; never an input.
 */
export const assignItemInputSchema = z
  .object({
    itemId: z.uuid(),
    eventDateId: z.uuid().optional(),
    quantity: z.number().int().min(1).max(ASSIGN_ITEM_QUANTITY_MAX).default(1),
  })
  .strict();

export type AssignItemInput = z.infer<typeof assignItemInputSchema>;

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

/**
 * Renders an attendee display ID as `${codePrefix}-${displayNumber}`
 * (for example `CRW-42`). No zero-padding, no fixed width. The rendered string
 * is never stored.
 */
export const formatAttendeeDisplayId = (
  codePrefix: string,
  displayNumber: number,
): string => `${codePrefix}-${displayNumber}`;

export type ParsedAttendeeDisplayId =
  | { ok: true; prefix: string; displayNumber: number }
  | { ok: false };

const POSITIVE_INTEGER = /^[1-9][0-9]*$/;

/**
 * Parses a rendered attendee display ID into its prefix and `displayNumber`.
 *
 * Splits on the **last** hyphen, so hyphenated prefixes (e.g. `VIP-CREW-19`)
 * still resolve the trailing number. The display number must be a positive
 * integer with no leading zero. The prefix is preserved for diagnostics only —
 * callers resolve attendees by `(event_id, display_number)`, so a stale prefix
 * (an attendee that moved guestlists) still resolves the correct attendee.
 */
export const parseAttendeeDisplayId = (
  value: string,
): ParsedAttendeeDisplayId => {
  const trimmed = value.trim();
  if (trimmed.length === 0) return { ok: false };

  const lastHyphen = trimmed.lastIndexOf("-");
  const prefix = lastHyphen === -1 ? "" : trimmed.slice(0, lastHyphen);
  const numberPart =
    lastHyphen === -1 ? trimmed : trimmed.slice(lastHyphen + 1);

  if (!POSITIVE_INTEGER.test(numberPart)) return { ok: false };

  const displayNumber = Number.parseInt(numberPart, 10);
  if (!Number.isSafeInteger(displayNumber) || displayNumber <= 0) {
    return { ok: false };
  }

  return { ok: true, prefix: prefix.toUpperCase(), displayNumber };
};
