export const itemCategoryValues = [
  "access",
  "voucher",
  "logistics",
  "equipment",
  "merch",
  "other",
] as const;
export type ItemCategory = (typeof itemCategoryValues)[number];

export const itemAppliesToModeValues = [
  "specific_dates",
  "not_date_specific",
] as const;
export type ItemAppliesToMode = (typeof itemAppliesToModeValues)[number];

export const itemAssignmentScopeValues = [
  "attendees",
  "orders",
  "attendees_and_orders",
  "operational",
] as const;
export type ItemAssignmentScope = (typeof itemAssignmentScopeValues)[number];

export const itemQuantityLimitModeValues = [
  "unlimited",
  "total",
  "per_date",
] as const;
export type ItemQuantityLimitMode =
  (typeof itemQuantityLimitModeValues)[number];

export const itemStatusValues = ["active", "archived"] as const;
export type ItemStatus = (typeof itemStatusValues)[number];
