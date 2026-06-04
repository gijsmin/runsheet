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

/**
 * Per-field policy controlling how attendee custom-field value changes appear in
 * the activity log:
 * - `none`: record no activity row for value changes.
 * - `field_only`: record which field changed (id/label/type/change kind), no values.
 * - `field_and_values`: also record display-safe old/new values. Read access
 *   redacts the values unless the viewer has `guestlist.custom_fields.view`.
 */
export const customFieldActivityAuditVisibilityValues = [
  "none",
  "field_only",
  "field_and_values",
] as const;
export type CustomFieldActivityAuditVisibility =
  (typeof customFieldActivityAuditVisibilityValues)[number];
