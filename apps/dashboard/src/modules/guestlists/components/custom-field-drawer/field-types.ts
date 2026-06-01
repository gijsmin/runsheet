import type { FieldType } from "@/modules/guestlists/lib/guestlist-form";

/** Field types available when creating a custom field. */
export const fieldTypes = [
  "TEXT",
  "LONG_TEXT",
  "EMAIL",
  "PHONE",
  "NUMBER",
  "DATE",
  "SELECT",
  "MULTI_SELECT",
  "CHECKBOX",
] as const satisfies readonly FieldType[];
