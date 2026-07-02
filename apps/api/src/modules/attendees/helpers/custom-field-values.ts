import type {
  AttendeeCustomFieldValueData,
  CustomField,
  Repositories,
} from "@runsheet/database";
import {
  type AttendeeCustomFieldValueEntry,
  normalizeAttendeeCustomFieldValue,
} from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";

/** A normalized value ready to upsert into `attendee_custom_field_values`. */
export type ResolvedCustomFieldValue = {
  customFieldId: string;
  value: AttendeeCustomFieldValueData;
};

export type ResolveAttendeeCustomFieldValuesResult = {
  /**
   * Normalized rows for fields that are active on the guestlist AND received a
   * non-empty value. Empty/omitted optional fields are not included here (callers
   * that diff against stored values clear them separately).
   */
  values: ResolvedCustomFieldValue[];
  /**
   * Normalized value for every PROVIDED active field, including explicit clears
   * (`null`). Omitted active fields are absent from the map. Used by the
   * set-values diff to distinguish "clear this field" from "leave unchanged".
   */
  providedByFieldId: Map<string, AttendeeCustomFieldValueData>;
  /** Active fields on the guestlist (in definition order) for diff/clear logic. */
  activeFields: CustomField[];
};

type UnknownFieldMode = "reject" | "ignore";

/** True for the empty stored values (null/undefined, blank string, empty array). */
export const isEmptyStoredValue = (
  value: AttendeeCustomFieldValueData | undefined,
): boolean => {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  return false;
};

/** Order-insensitive equality between two stored custom-field values. */
export const storedValuesEqual = (
  a: AttendeeCustomFieldValueData | undefined,
  b: AttendeeCustomFieldValueData | undefined,
): boolean => {
  const left = a ?? null;
  const right = b ?? null;
  if (Array.isArray(left) && Array.isArray(right)) {
    if (left.length !== right.length) return false;
    const sortedA = [...left].sort();
    const sortedB = [...right].sort();
    return sortedA.every((value, index) => value === sortedB[index]);
  }
  return left === right;
};

/**
 * Validates a set of attendee custom-field value entries against the ACTIVE
 * custom-field definitions of one guestlist (spec 0029 §Validation Rules).
 *
 * Behavior:
 * - Loads the guestlist's active (non-deleted) `0026` custom fields.
 * - Validates each provided entry with `normalizeAttendeeCustomFieldValue` using
 *   that field's type/options/required.
 * - A provided entry whose `customFieldId` is NOT an active field on the guestlist
 *   is rejected (`INVALID_INPUT`) under `onUnknownField: "reject"` (create/set), or
 *   silently ignored under `"ignore"` (the guestlist-move required-field gate,
 *   where values for fields absent on the target are preserved but hidden).
 * - Every REQUIRED active field must resolve to a valid non-empty value; a missing
 *   or empty required field is rejected (`INVALID_INPUT`).
 *
 * Returns the normalized non-empty rows to upsert plus the active field list.
 * Shared by `create-attendee`, the guestlist-move gate, and (Task 08)
 * `set-attendee-custom-field-values`.
 */
export const resolveAttendeeCustomFieldValues = async (args: {
  repos: Repositories;
  guestlistId: string;
  inputValues: readonly AttendeeCustomFieldValueEntry[];
  onUnknownField?: UnknownFieldMode;
  /**
   * Stored values per field id for an EXISTING attendee (the edit path). When
   * provided, a required field that resolves empty is allowed as long as it was
   * ALREADY empty — i.e. only CLEARING a filled required field is rejected, so a
   * required field left empty by a later field addition does not block edits to
   * other fields. Omit it (create / guestlist-move gate) to keep the strict
   * "every required field must be non-empty" rule.
   */
  existingByFieldId?: ReadonlyMap<string, AttendeeCustomFieldValueData>;
}): Promise<ResolveAttendeeCustomFieldValuesResult> => {
  const onUnknownField: UnknownFieldMode = args.onUnknownField ?? "reject";

  const activeFields = await args.repos.customFields.listByGuestlistIds({
    guestlistIds: [args.guestlistId],
  });
  const fieldById = new Map(activeFields.map((field) => [field.id, field]));

  const providedById = new Map<string, unknown>();
  for (const entry of args.inputValues) {
    if (!fieldById.has(entry.customFieldId)) {
      if (onUnknownField === "reject") {
        throw new ApiError(
          "INVALID_INPUT",
          "Custom field is not active on this guestlist",
          {
            path: ["customFieldValues"],
            details: { fieldId: entry.customFieldId },
          },
        );
      }
      // "ignore": value belongs to a field outside the target guestlist; it is
      // preserved on the attendee and stays hidden, so it does not gate the move.
      continue;
    }
    providedById.set(entry.customFieldId, entry.value);
  }

  const values: ResolvedCustomFieldValue[] = [];
  const providedByFieldId = new Map<string, AttendeeCustomFieldValueData>();
  for (const field of activeFields) {
    const provided = providedById.has(field.id);
    const result = normalizeAttendeeCustomFieldValue({
      type: field.type,
      options: field.options ?? [],
      required: field.required,
      value: provided ? providedById.get(field.id) : null,
    });
    if (!result.ok) {
      // Edit path only: a required field that is still empty because it was
      // ALREADY empty (not being cleared from a value) is allowed — it must not
      // block edits to other fields. Clearing a filled required field, and the
      // create / move gate (no `existingByFieldId`), still reject.
      const isUnchangedEmptyRequired =
        result.code === "REQUIRED" &&
        args.existingByFieldId !== undefined &&
        isEmptyStoredValue(args.existingByFieldId.get(field.id));
      if (!isUnchangedEmptyRequired) {
        throw new ApiError("INVALID_INPUT", result.message, {
          path: ["customFieldValues"],
          details: { fieldId: field.id, code: result.code },
        });
      }
      if (provided) providedByFieldId.set(field.id, null);
      continue;
    }
    if (provided) {
      providedByFieldId.set(field.id, result.value);
      // Only the insert path consumes `values`; an explicit clear (null) is
      // surfaced through `providedByFieldId` for the diff path instead.
      if (result.value !== null) {
        values.push({ customFieldId: field.id, value: result.value });
      }
    }
  }

  return { values, providedByFieldId, activeFields };
};
