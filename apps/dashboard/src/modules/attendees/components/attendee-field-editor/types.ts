import type { Dispatch } from "react";
import type {
  FieldValueAction,
  FieldValueState,
} from "@/modules/attendees/lib/attendee-form-model";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

export type FieldControlProps = {
  field: CustomFieldRecord;
  value: FieldValueState[string];
  error: string | undefined;
  disabled: boolean;
  dispatch: Dispatch<FieldValueAction>;
};
