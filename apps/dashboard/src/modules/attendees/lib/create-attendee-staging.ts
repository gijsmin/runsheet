/**
 * Pure staging helpers shared by the Create Attendee page: the staged-relation
 * shape, the follow-up mutation mappers, the quick/optional custom-field split,
 * and the unsaved-change ("meaningful input") guard. No React/GraphQL so they
 * unit-test directly. (Relocated out of the removed `attendee-create-pane/`.)
 */

import type { AttendeeRelationType } from "@runsheet/validation";
import type { CreateAttendeeRemarkInput } from "@/modules/attendees/api/use-attendee-remark-mutations";
import type { AddRelatedAttendeeInput } from "@/modules/attendees/api/use-related-attendee-mutations";
import type {
  FieldValue,
  FieldValueState,
} from "@/modules/attendees/lib/attendee-form-model";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

/** A related attendee staged in client state until the attendee is created. */
export type StagedRelation = {
  tempId: string;
  relatedAttendeeId: string;
  name: string;
  displayId: string;
  relationType: AttendeeRelationType | null;
};

/**
 * Splits a guestlist's ACTIVE custom fields into "quick" fields (shown by
 * default — `required` or `sticky`) and "optional" fields (revealed via chips).
 * Data-driven, never a hardcoded list.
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
 * Drives the unsaved-change guard on Cancel/Back: an untouched draft leaves
 * silently, a meaningful one prompts. `stagedItemCount` is the matrix item-type
 * count (any staged quantity).
 */
export const hasMeaningfulCreateInput = (args: {
  name: string;
  email: string;
  fieldValues: FieldValueState;
  stagedItemCount: number;
  relations: readonly StagedRelation[];
  note: string;
}): boolean => {
  if (args.name.trim().length > 0) return true;
  if (args.email.trim().length > 0) return true;
  if (args.note.trim().length > 0) return true;
  if (args.stagedItemCount > 0) return true;
  if (args.relations.length > 0) return true;
  return Object.values(args.fieldValues).some(
    (value) => !isFieldValueEmpty(value),
  );
};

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
