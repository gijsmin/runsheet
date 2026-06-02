/**
 * Pure, framework-free state model for the shared attendee custom-field value
 * editor. The create/edit forms and detail Overview tab import this stable
 * barrel while the implementation stays split by concern below.
 */

export type { CustomFieldSaveDecision } from "@/modules/attendees/lib/attendee-form-model/autosave";
export {
  customFieldValuesEqual,
  getCustomFieldSaveDecision,
} from "@/modules/attendees/lib/attendee-form-model/autosave";
export type {
  CustomFieldValueEntry,
  FieldValue,
  FieldValueErrors,
  FieldValueState,
} from "@/modules/attendees/lib/attendee-form-model/field-types";
export {
  coerceFieldValue,
  emptyValueForType,
  getActiveCustomFields,
  parseFieldOptions,
  toCustomFieldType,
} from "@/modules/attendees/lib/attendee-form-model/field-types";
export type {
  AttendeeFieldErrorKey,
  FieldValueAction,
} from "@/modules/attendees/lib/attendee-form-model/field-values";
export {
  buildFieldValueState,
  fieldValueReducer,
  normalizeFieldValues,
  toValueEntries,
} from "@/modules/attendees/lib/attendee-form-model/field-values";
export type {
  AttendeeFormErrorKey,
  AttendeeIdentityDraft,
  AttendeeIdentityErrors,
  AttendeeIdentityField,
  AutosaveDecision,
} from "@/modules/attendees/lib/attendee-form-model/identity";
export {
  buildCreateInput,
  buildUpdateInput,
  getIdentityFieldDecision,
  isEmptyUpdate,
  validateAttendeeIdentity,
} from "@/modules/attendees/lib/attendee-form-model/identity";
