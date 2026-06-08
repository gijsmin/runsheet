import type { AssignItemInput } from "@/modules/attendees/api/use-assigned-item-mutations";
import type { CreateAttendeeRemarkInput } from "@/modules/attendees/api/use-attendee-remark-mutations";
import type { AddRelatedAttendeeInput } from "@/modules/attendees/api/use-related-attendee-mutations";
import type {
  StagedAssignedItem,
  StagedRelation,
} from "@/modules/attendees/components/attendee-create-pane/types";
import type { AssignSpec } from "@/modules/attendees/lib/assigned-items-orchestration";
import type { AssignableItemOption } from "@/modules/attendees/lib/assigned-items-types";
import type {
  FieldValue,
  FieldValueState,
} from "@/modules/attendees/lib/attendee-form-model";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

/**
 * Splits a guestlist's ACTIVE custom fields into the create pane's "quick"
 * fields (shown by default) and "optional" fields (revealed via `+ chips` /
 * "Show all fields"). Data-driven, never a hardcoded field list: a field is a
 * quick field when it is `required` or `sticky`; everything else is optional.
 */
export const splitCustomFields = (
  fields: readonly CustomFieldRecord[],
): { quick: CustomFieldRecord[]; optional: CustomFieldRecord[] } => {
  const quick: CustomFieldRecord[] = [];
  const optional: CustomFieldRecord[] = [];
  for (const field of fields) {
    if (field.required || field.sticky) quick.push(field);
    else optional.push(field);
  }
  return { quick, optional };
};

/** True when an editor field value carries no user input. */
export const isFieldValueEmpty = (value: FieldValue): boolean =>
  value === null ||
  value === "" ||
  value === false ||
  (Array.isArray(value) && value.length === 0);

/**
 * Whether the create draft holds anything worth confirming before discard.
 * Drives the unsaved-change guard: an untouched draft closes silently, a
 * meaningful one prompts. Covers identity, any edited custom field, and any
 * staged item / relation / note.
 */
export const hasMeaningfulCreateInput = (args: {
  name: string;
  email: string;
  fieldValues: FieldValueState;
  items: readonly StagedAssignedItem[];
  relations: readonly StagedRelation[];
  note: string;
}): boolean => {
  if (args.name.trim().length > 0) return true;
  if (args.email.trim().length > 0) return true;
  if (args.note.trim().length > 0) return true;
  if (args.items.length > 0) return true;
  if (args.relations.length > 0) return true;
  return Object.values(args.fieldValues).some(
    (value) => !isFieldValueEmpty(value),
  );
};

/**
 * Maps a staged item to the `assignItem` mutation input. Create-pane items are
 * always review-first (`PENDING_REVIEW`); approval is an explicit later action
 * in the detail pane, so the create flow never needs `item.approve`.
 */
export const stagedItemToAssignInput = (
  item: StagedAssignedItem,
): AssignItemInput => ({
  itemId: item.itemId,
  ...(item.eventDateId ? { eventDateId: item.eventDateId } : {}),
  quantity: item.quantity,
  approvalIntent: "PENDING_REVIEW",
});

/** Maps a staged relation to the `addRelatedAttendee` mutation input. */
export const stagedRelationToInput = (
  relation: StagedRelation,
): AddRelatedAttendeeInput => ({
  relatedAttendeeId: relation.relatedAttendeeId,
  ...(relation.relationType ? { relationType: relation.relationType } : {}),
});

/** Maps the internal note to the `createAttendeeRemark` input (trimmed body). */
export const noteToRemarkInput = (note: string): CreateAttendeeRemarkInput => ({
  body: note.trim(),
});

/**
 * Builds a staged item from an `AssignItemDialog` spec plus the chosen item's
 * display option, resolving the event-date label from the item's valid dates.
 * `tempId` is supplied by the caller (client-only key).
 */
export const specToStagedItem = (
  spec: AssignSpec,
  item: AssignableItemOption,
  tempId: string,
): StagedAssignedItem => {
  const date = spec.eventDateId
    ? (item.dates.find((entry) => entry.id === spec.eventDateId) ?? null)
    : null;
  return {
    tempId,
    itemId: item.id,
    name: item.name,
    category: item.category ?? null,
    icon: item.icon ?? null,
    color: item.color ?? null,
    eventDateId: spec.eventDateId,
    eventDateLabel: date?.label ?? null,
    quantity: spec.quantity,
  };
};
