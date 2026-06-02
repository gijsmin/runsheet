import type { FieldValueState } from "@/modules/attendees/lib/attendee-form-model";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

export const PLACEHOLDER = "__none__";

export const inputTypeFor = (type: CustomFieldRecord["type"]): string => {
  switch (type) {
    case "EMAIL":
      return "email";
    case "NUMBER":
      return "number";
    case "DATE":
      return "date";
    case "PHONE":
      return "tel";
    default:
      return "text";
  }
};

export const inputStringValue = (value: FieldValueState[string]): string => {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return "";
};

export const errorList = (
  error: string | undefined,
): Array<{ message: string }> => (error ? [{ message: error }] : []);
