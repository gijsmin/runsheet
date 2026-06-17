import type { AssignItemInput } from "@/modules/attendees/api/use-assigned-item-mutations";
import type { CreateAttendeeInput } from "@/modules/attendees/api/use-attendee-mutations";
import type { CreateAttendeeRemarkInput } from "@/modules/attendees/api/use-attendee-remark-mutations";
import type { AddRelatedAttendeeInput } from "@/modules/attendees/api/use-related-attendee-mutations";
import {
  type AttendeeIdentityDraft,
  buildCreateInput,
} from "@/modules/attendees/lib/attendee-form-model";
import type { CustomFieldValueEntry } from "@/modules/attendees/lib/attendee-form-model/field-types";
import {
  noteToRemarkInput,
  type StagedRelation,
  stagedRelationToInput,
} from "@/modules/attendees/lib/create-attendee-staging";
import { quantitiesToAssignInputs } from "@/modules/attendees/lib/item-assignment/create-item-assignment";
import type { ItemAssignmentTable } from "@/modules/attendees/lib/item-assignment/item-assignment-table";

/**
 * Pure payload builders for the Create Attendee submit flow — no React, no
 * mutations, no toasts, no navigation. The page keeps the orchestration and
 * calls these to shape its inputs.
 */

/** Identity + custom fields + attending dates → the atomic create payload. */
export const buildCreateAttendeeInput = (
  draft: AttendeeIdentityDraft,
  customFieldValues: readonly CustomFieldValueEntry[],
  eventDateIds: readonly string[],
): CreateAttendeeInput => ({
  ...buildCreateInput(draft, customFieldValues),
  eventDateIds: [...eventDateIds],
});

/** The follow-up payloads persisted after a successful create. */
export type CreateAttendeeFollowUps = {
  assignInputs: readonly AssignItemInput[];
  relationInputs: readonly AddRelatedAttendeeInput[];
  remarkInput: CreateAttendeeRemarkInput | null;
};

/** Staged items / relations / note → their follow-up mutation payloads. */
export const buildCreateAttendeeFollowUps = (input: {
  table: ItemAssignmentTable;
  relations: readonly StagedRelation[];
  note: string;
}): CreateAttendeeFollowUps => ({
  assignInputs: quantitiesToAssignInputs(input.table),
  relationInputs: input.relations.map(stagedRelationToInput),
  remarkInput:
    input.note.trim().length > 0 ? noteToRemarkInput(input.note) : null,
});
