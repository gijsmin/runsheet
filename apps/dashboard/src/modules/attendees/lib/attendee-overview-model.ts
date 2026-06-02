import type { AttendeeAssignedItem } from "@/modules/attendees/lib/attendee-detail-records";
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

type AssignedItemSummaryStatus = Extract<
  AttendeeAssignedItem["status"],
  "PENDING" | "APPROVED" | "DECLINED"
>;

export type AssignedItemSummaryRecord = AttendeeAssignedItem & {
  status: AssignedItemSummaryStatus;
};

export type AssignedItemSummaryGroup = {
  key: string;
  assignedItem: AssignedItemSummaryRecord;
  quantity: number;
};

const SUMMARY_ITEM_STATUSES: readonly AssignedItemSummaryStatus[] = [
  "PENDING",
  "APPROVED",
  "DECLINED",
];

export const groupAssignedItemSummary = (
  assignedItems: readonly AttendeeAssignedItem[],
  limit = 3,
): {
  groups: AssignedItemSummaryGroup[];
  visibleGroups: AssignedItemSummaryGroup[];
  hiddenCount: number;
} => {
  const groups = new Map<string, AssignedItemSummaryGroup>();

  for (const assignedItem of assignedItems) {
    if (!isSummaryAssignedItem(assignedItem)) continue;
    const eventDateKey = assignedItem.eventDate?.id ?? "all-dates";
    const key = `${assignedItem.item.id}:${eventDateKey}:${assignedItem.status}`;
    const existing = groups.get(key);

    if (existing) {
      existing.quantity += 1;
      continue;
    }

    groups.set(key, { key, assignedItem, quantity: 1 });
  }

  const grouped = Array.from(groups.values());
  const visibleGroups = grouped.slice(0, limit);

  return {
    groups: grouped,
    visibleGroups,
    hiddenCount: Math.max(0, grouped.length - visibleGroups.length),
  };
};

const isSummaryAssignedItem = (
  assignedItem: AttendeeAssignedItem,
): assignedItem is AssignedItemSummaryRecord =>
  SUMMARY_ITEM_STATUSES.some((status) => status === assignedItem.status);
