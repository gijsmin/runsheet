import type { Dispatch } from "react";
import type {
  FieldValueAction,
  FieldValueErrors,
  FieldValueState,
} from "@/modules/attendees/lib/attendee-form-model";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

export type AttendeeFieldEditorProps = {
  /** ACTIVE custom fields of the attendee's current (or selected) guestlist. */
  fields: readonly CustomFieldRecord[];
  values: FieldValueState;
  errors: FieldValueErrors;
  disabled: boolean;
  dispatch: Dispatch<FieldValueAction>;
};

export type FieldControlProps = {
  field: CustomFieldRecord;
  value: FieldValueState[string];
  error: string | undefined;
  disabled: boolean;
  dispatch: Dispatch<FieldValueAction>;
};
