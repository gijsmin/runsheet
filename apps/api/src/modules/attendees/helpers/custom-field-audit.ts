import type {
  AttendeeCustomFieldValueData,
  CustomField,
  CustomFieldActivityAuditVisibility,
  CustomFieldType,
} from "@runsheet/database";

/**
 * The activity row `type` whose metadata carries a custom-field `audit` object.
 * Used by the read-time redaction pass to find rows that may expose values.
 */
export const CUSTOM_FIELD_AUDIT_ACTIVITY_TYPE =
  "attendee.custom_field_value_updated";

/**
 * Kind of change recorded for a custom-field value. The recorder emits `added`
 * (empty → value), `cleared` (value → empty), and `changed` (value → value);
 * `removed` is reserved for forward compatibility and treated as a synonym of
 * `cleared` by the frontend.
 */
export type CustomFieldAuditChangeKind =
  | "added"
  | "removed"
  | "changed"
  | "cleared";

/**
 * Structured audit payload stored under `metadata.audit` for
 * `attendee.custom_field_value_updated`. Display values are present only for the
 * `field_and_values` policy and are stripped on read for viewers without
 * `guestlist.custom_fields.view` (`values_redacted` then marks the omission).
 */
export type CustomFieldAuditMetadata = {
  field_id: string;
  field_label: string;
  field_type: CustomFieldType;
  audit_visibility: CustomFieldActivityAuditVisibility;
  change_kind: CustomFieldAuditChangeKind;
  old_display_value?: string | null;
  new_display_value?: string | null;
  values_redacted?: true;
};

/** Reads a field's audit policy, defaulting to `field_and_values` if unset. */
export const getCustomFieldAuditVisibility = (
  field: Pick<CustomField, "activityAuditVisibility">,
): CustomFieldActivityAuditVisibility =>
  field.activityAuditVisibility ?? "field_and_values";

/** True for the "empty" stored values (null/undefined, blank string, empty array). */
const isEmptyValue = (
  value: AttendeeCustomFieldValueData | undefined,
): boolean => {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  return false;
};

/** Order-insensitive equality between two stored custom-field values. */
const valuesEqual = (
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
 * Resolves a stored value to a display-safe string, never leaking internal ids:
 * select/multi_select map option values → labels (joined for multi), checkbox →
 * Yes/No, date keeps its stable `YYYY-MM-DD` string, number is stringified, and
 * text-like types pass through trimmed. Empty values resolve to `null`.
 */
export const resolveCustomFieldDisplayValue = (
  field: Pick<CustomField, "type" | "options">,
  value: AttendeeCustomFieldValueData | undefined,
): string | null => {
  if (isEmptyValue(value)) return null;

  const labelFor = (optionValue: string): string =>
    field.options?.find((option) => option.value === optionValue)?.label ??
    optionValue;

  switch (field.type) {
    case "select":
      return typeof value === "string" ? labelFor(value) : null;
    case "multi_select":
      return Array.isArray(value)
        ? value.map((entry) => labelFor(entry)).join(", ")
        : null;
    case "checkbox":
      return value === true ? "Yes" : value === false ? "No" : null;
    case "number":
      return typeof value === "number" ? String(value) : null;
    case "date":
    case "text":
    case "long_text":
    case "email":
    case "phone":
      return typeof value === "string" ? value.trim() : null;
  }
};

/**
 * Classifies a value transition into a change kind, normalizing
 * undefined/null/blank/empty-array to a single "empty" so resubmitting the same
 * value (or empty → empty) is a no-op (`null`).
 */
export const classifyCustomFieldChange = (
  oldValue: AttendeeCustomFieldValueData | undefined,
  newValue: AttendeeCustomFieldValueData | undefined,
): CustomFieldAuditChangeKind | null => {
  const oldEmpty = isEmptyValue(oldValue);
  const newEmpty = isEmptyValue(newValue);
  if (oldEmpty && newEmpty) return null;
  if (oldEmpty) return "added";
  if (newEmpty) return "cleared";
  return valuesEqual(oldValue, newValue) ? null : "changed";
};

/**
 * Builds the `{ audit }` metadata for one changed custom-field value per the
 * field's policy. Returns `null` when the field is `none` or the transition is a
 * no-op, signalling the caller to record nothing. Display values are included
 * only for `field_and_values`.
 */
export const buildCustomFieldAuditMetadata = (args: {
  field: Pick<
    CustomField,
    "id" | "label" | "type" | "options" | "activityAuditVisibility"
  >;
  oldValue: AttendeeCustomFieldValueData | undefined;
  newValue: AttendeeCustomFieldValueData | undefined;
}): { audit: CustomFieldAuditMetadata } | null => {
  const visibility = getCustomFieldAuditVisibility(args.field);
  if (visibility === "none") return null;

  const changeKind = classifyCustomFieldChange(args.oldValue, args.newValue);
  if (changeKind === null) return null;

  const audit: CustomFieldAuditMetadata = {
    field_id: args.field.id,
    field_label: args.field.label,
    field_type: args.field.type,
    audit_visibility: visibility,
    change_kind: changeKind,
  };

  if (visibility === "field_and_values") {
    audit.old_display_value = resolveCustomFieldDisplayValue(
      args.field,
      args.oldValue,
    );
    audit.new_display_value = resolveCustomFieldDisplayValue(
      args.field,
      args.newValue,
    );
  }

  return { audit };
};

/**
 * Strips display values from a custom-field `audit` metadata object when the
 * viewer is not permitted to see them, leaving the field identity/kind intact
 * and flagging the omission with `values_redacted`. Pure: returns the input
 * unchanged when the viewer may see values or there is nothing to redact.
 */
export const redactCustomFieldAuditMetadataForViewer = (
  metadata: Record<string, unknown>,
  canViewFieldValues: boolean,
): Record<string, unknown> => {
  if (canViewFieldValues) return metadata;
  const audit = metadata.audit;
  if (!audit || typeof audit !== "object" || Array.isArray(audit)) {
    return metadata;
  }
  const {
    old_display_value: _old,
    new_display_value: _new,
    ...rest
  } = audit as Record<string, unknown>;
  if (!("old_display_value" in audit) && !("new_display_value" in audit)) {
    return metadata;
  }
  return { ...metadata, audit: { ...rest, values_redacted: true } };
};

type ActivityRowLike = {
  type: string;
  eventId: string | null;
  metadata: Record<string, unknown>;
};

/**
 * Redacts custom-field display values from a page of activity rows for the
 * current viewer. `canViewFieldValuesForEvent` is resolved (and memoized) per
 * distinct event so a single feed can mix events the viewer can and cannot see
 * field values for. Rows of other types pass through untouched.
 */
export const redactCustomFieldAuditPageRows = async <T extends ActivityRowLike>(
  rows: readonly T[],
  canViewFieldValuesForEvent: (eventId: string) => Promise<boolean>,
): Promise<T[]> => {
  const cache = new Map<string, boolean>();
  const out: T[] = [];
  for (const row of rows) {
    if (row.type !== CUSTOM_FIELD_AUDIT_ACTIVITY_TYPE || !row.eventId) {
      out.push(row);
      continue;
    }
    let canView = cache.get(row.eventId);
    if (canView === undefined) {
      canView = await canViewFieldValuesForEvent(row.eventId);
      cache.set(row.eventId, canView);
    }
    out.push(
      canView
        ? row
        : {
            ...row,
            metadata: redactCustomFieldAuditMetadataForViewer(
              row.metadata,
              false,
            ),
          },
    );
  }
  return out;
};
