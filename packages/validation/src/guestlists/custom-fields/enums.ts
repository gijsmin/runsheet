import { z } from "zod";

export const customFieldTypeValues = [
  "text",
  "long_text",
  "email",
  "phone",
  "number",
  "date",
  "select",
  "multi_select",
  "checkbox",
] as const;
export type CustomFieldType = (typeof customFieldTypeValues)[number];

export const customFieldStatusValues = ["active", "archived"] as const;
export type CustomFieldStatus = (typeof customFieldStatusValues)[number];

export const customFieldStatusInputSchema = z
  .enum(["ACTIVE", "ARCHIVED"])
  .transform(
    (value): CustomFieldStatus => value.toLowerCase() as CustomFieldStatus,
  );

export const customFieldTypeInputSchema = z
  .enum([
    "TEXT",
    "LONG_TEXT",
    "EMAIL",
    "PHONE",
    "NUMBER",
    "DATE",
    "SELECT",
    "MULTI_SELECT",
    "CHECKBOX",
  ])
  .transform(
    (value): CustomFieldType =>
      value.toLowerCase() as (typeof customFieldTypeValues)[number],
  );

export const optionFieldTypes = new Set<CustomFieldType>([
  "select",
  "multi_select",
]);
