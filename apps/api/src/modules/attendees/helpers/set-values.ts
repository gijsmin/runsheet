import type {
  Attendee,
  AttendeeCustomFieldValueData,
  CustomField,
  Repositories,
} from "@runsheet/database";
import type { AttendeeCustomFieldValueEntry } from "@runsheet/validation";
import { recordAttendeeCustomFieldValueUpdated } from "../activity";
import { buildCustomFieldAuditMetadata } from "./custom-field-audit";
import {
  type ResolvedCustomFieldValue,
  resolveAttendeeCustomFieldValues,
} from "./custom-field-values";

/** True when two stored custom-field values are equal (order-insensitive for arrays). */
const valuesEqual = (
  a: AttendeeCustomFieldValueData | undefined,
  b: AttendeeCustomFieldValueData,
): boolean => {
  const left = a ?? null;
  if (left === null || b === null) return left === b;
  if (Array.isArray(left) && Array.isArray(b)) {
    if (left.length !== b.length) return false;
    const sortedA = [...left].sort();
    const sortedB = [...b].sort();
    return sortedA.every((value, index) => value === sortedB[index]);
  }
  return left === b;
};

/**
 * Applies a full desired set of custom-field values to an attendee inside the
 * caller's transaction, then records `attendee.custom_field_value_updated` once
 * per CHANGED field. The desired set is interpreted against the attendee's
 * CURRENT guestlist active fields:
 *
 * - a provided non-empty value is upserted,
 * - a provided-empty value (or an active field omitted from the input) clears the
 *   stored value,
 * - values for fields NOT active on the current guestlist are left untouched
 *   (preserved + hidden).
 *
 * Required active fields without a valid value are rejected before any write
 * (via `resolveAttendeeCustomFieldValues`). Returns the number of changed fields
 * so callers can fold it into a no-op decision. Shared by `update-attendee` and
 * (Task 08) `set-attendee-custom-field-values`.
 */
export const applySetCustomFieldValues = async (args: {
  repos: Repositories;
  attendee: Attendee;
  workspaceId: string;
  inputValues: readonly AttendeeCustomFieldValueEntry[];
  actorUserId: string;
}): Promise<{ changedFieldIds: string[] }> => {
  const { repos, attendee, workspaceId, actorUserId } = args;

  const existingRows = await repos.attendeeCustomFieldValues.listByAttendeeIds({
    attendeeIds: [attendee.id],
  });
  const existingByFieldId = new Map(
    existingRows.map((row) => [row.customFieldId, row.value]),
  );

  // Edit path: pass the stored values so the required check only rejects
  // CLEARING a filled required field — an already-empty required field (e.g.
  // added after this attendee was created) must not block editing other fields.
  const { providedByFieldId, activeFields } =
    await resolveAttendeeCustomFieldValues({
      repos,
      guestlistId: attendee.guestlistId,
      inputValues: args.inputValues,
      existingByFieldId,
    });

  const toUpsert: ResolvedCustomFieldValue[] = [];
  const toClear: string[] = [];
  const changedFieldIds: string[] = [];
  // Carry the changed field + its old/new value so the activity recorder can
  // build display-safe audit metadata per the field's policy.
  const changes: Array<{
    field: CustomField;
    oldValue: AttendeeCustomFieldValueData | undefined;
    newValue: AttendeeCustomFieldValueData;
  }> = [];

  for (const field of activeFields) {
    // Full-replace semantics: an active field omitted from the input clears.
    const desired = providedByFieldId.has(field.id)
      ? (providedByFieldId.get(field.id) ?? null)
      : null;
    const existing = existingByFieldId.get(field.id);

    if (valuesEqual(existing, desired)) continue;

    changedFieldIds.push(field.id);
    changes.push({ field, oldValue: existing, newValue: desired });
    if (desired === null) {
      if (existingByFieldId.has(field.id)) toClear.push(field.id);
    } else {
      toUpsert.push({ customFieldId: field.id, value: desired });
    }
  }

  for (const value of toUpsert) {
    await repos.attendeeCustomFieldValues.upsert({
      workspaceId,
      eventId: attendee.eventId,
      attendeeId: attendee.id,
      customFieldId: value.customFieldId,
      value: value.value,
      updatedByUserId: actorUserId,
    });
  }
  if (toClear.length > 0) {
    await repos.attendeeCustomFieldValues.deleteByAttendeeAndFields({
      attendeeId: attendee.id,
      customFieldIds: toClear,
    });
  }

  for (const change of changes) {
    const built = buildCustomFieldAuditMetadata({
      field: change.field,
      oldValue: change.oldValue,
      newValue: change.newValue,
    });
    // `null` means the field's policy is `none` (record nothing).
    if (!built) continue;
    await recordAttendeeCustomFieldValueUpdated(repos, {
      workspaceId,
      eventId: attendee.eventId,
      actorUserId,
      attendeeId: attendee.id,
      audit: built.audit,
    });
  }

  return { changedFieldIds };
};
