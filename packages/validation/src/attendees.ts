/**
 * Attendee input schemas and pure attendee helpers for `@runsheet/validation`.
 *
 * This module is import-safe for both the API and the dashboard: it depends only
 * on `zod` and sibling validation modules, never on `apps/api`. The 0029 slice is
 * internal-only, so no input here accepts `source`, `status`, `displayNumber`, or
 * any order/portal field - those are server-allocated or out of scope.
 */

export {
  type AssignItemInput,
  assignItemInputSchema,
} from "./attendees/assigned-items";
export {
  type AttendeeCustomFieldValueEntry,
  type AttendeeCustomFieldValueErrorCode,
  type AttendeeCustomFieldValueResult,
  attendeeCustomFieldValueEntrySchema,
  attendeeCustomFieldValuesSchema,
  type NormalizedAttendeeCustomFieldValue,
  normalizeAttendeeCustomFieldValue,
  type SetAttendeeCustomFieldValuesInput,
  setAttendeeCustomFieldValuesInputSchema,
} from "./attendees/custom-field-values";
export {
  formatAttendeeDisplayId,
  type ParsedAttendeeDisplayId,
  parseAttendeeDisplayId,
} from "./attendees/display-id";
export {
  attendeeRemarkBodySchema,
  type CreateAttendeeRemarkInput,
  createAttendeeRemarkInputSchema,
  type UpdateAttendeeRemarkInput,
  updateAttendeeRemarkInputSchema,
} from "./attendees/remarks";
export {
  attendeeEmailSchema,
  attendeeNameSchema,
} from "./attendees/primitives";
export {
  type AddRelatedAttendeeInput,
  type AttendeeRelationType,
  addRelatedAttendeeInputSchema,
  attendeeRelationTypeKeys,
  relationTypeSchema,
} from "./attendees/relations";
export {
  type CreateAttendeeInput,
  createAttendeeInputSchema,
  type UpdateAttendeeInput,
  updateAttendeeInputSchema,
} from "./attendees/schemas";
