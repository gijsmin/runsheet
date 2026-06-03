import {
  type FieldValue,
  toValueEntries,
} from "@/modules/attendees/lib/attendee-form-model";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

export const CUSTOM_FIELDS_VISIBLE_LIMIT = 6;

export type AttendeeOverviewModel = {
  canEdit: boolean;
  canManageRelated: boolean;
  hasOverflowFields: boolean;
  visibleFields: readonly CustomFieldRecord[];
  storedById: ReadonlyMap<string, FieldValue>;
};

export type LoadedCustomFieldValue = Parameters<
  typeof toValueEntries
>[0][number];

export const buildAttendeeOverviewModel = ({
  activeFields,
  customFieldValues,
  showAllFields,
  canUpdate,
  canManageRelated,
  isArchived,
}: {
  activeFields: readonly CustomFieldRecord[];
  customFieldValues: readonly LoadedCustomFieldValue[];
  showAllFields: boolean;
  canUpdate: boolean;
  canManageRelated: boolean;
  isArchived: boolean;
}): AttendeeOverviewModel => {
  const hasOverflowFields = activeFields.length > CUSTOM_FIELDS_VISIBLE_LIMIT;
  const visibleFields =
    hasOverflowFields && !showAllFields
      ? activeFields.slice(0, CUSTOM_FIELDS_VISIBLE_LIMIT)
      : activeFields;

  return {
    canEdit: canUpdate && !isArchived,
    canManageRelated: canManageRelated && !isArchived,
    hasOverflowFields,
    visibleFields,
    storedById: buildStoredCustomFieldValueMap(customFieldValues),
  };
};

export const buildStoredCustomFieldValueMap = (
  values: readonly LoadedCustomFieldValue[],
): ReadonlyMap<string, FieldValue> => {
  const map = new Map<string, FieldValue>();
  for (const entry of toValueEntries(values)) {
    map.set(entry.customFieldId, entry.value);
  }
  return map;
};
