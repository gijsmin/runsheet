import type { useTranslation } from "@runsheet/i18n";
import {
  customFieldValueEquals,
  validateCustomFieldValue,
} from "@/modules/attendees/lib/attendee-detail-fields";
import type { FieldValue } from "@/modules/attendees/lib/attendee-form-model";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

export const PLACEHOLDER_REQUIRED = "attendees.overview.addRequired" as const;

/**
 * Empty-field placeholder for a custom field. Optional fields read "Add {label}"
 * while required fields keep the plain "Add" prompt.
 */
export const fieldPlaceholder = (
  t: ReturnType<typeof useTranslation>,
  field: CustomFieldRecord,
): string =>
  field.required
    ? t(PLACEHOLDER_REQUIRED)
    : t("attendees.overview.addField", { label: field.label });

/**
 * SELECT-field validator narrowed to the inline-select value type. A SELECT
 * normalizes to an option value or `null`.
 */
export const selectValidator = (
  field: CustomFieldRecord,
  draft: string | null,
): { ok: true; value: string | null } | { ok: false; errorKey: string } => {
  const result = validateCustomFieldValue(field, draft);
  if (!result.ok) return result;
  return {
    ok: true,
    value: typeof result.value === "string" ? result.value : null,
  };
};

export const multiSelectValueChanged = (
  draft: readonly string[],
  stored: readonly string[],
): boolean => !customFieldValueEquals([...draft], [...stored] as FieldValue);
