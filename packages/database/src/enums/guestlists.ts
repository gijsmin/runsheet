export const guestlistStatusValues = ["active", "archived"] as const;
export type GuestlistStatus = (typeof guestlistStatusValues)[number];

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
