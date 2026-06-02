import { z } from "zod";

export const itemCategoryValues = [
  "access",
  "voucher",
  "logistics",
  "equipment",
  "merch",
  "other",
] as const;
export type ItemCategory = (typeof itemCategoryValues)[number];

export const itemAssignmentScopeValues = [
  "attendees",
  "orders",
  "attendees_and_orders",
  "operational",
] as const;
export type ItemAssignmentScope = (typeof itemAssignmentScopeValues)[number];

export const itemAppliesToModeValues = [
  "specific_dates",
  "not_date_specific",
] as const;
export type ItemAppliesToMode = (typeof itemAppliesToModeValues)[number];

export const itemQuantityLimitModeValues = [
  "unlimited",
  "total",
  "per_date",
] as const;
export type ItemQuantityLimitMode =
  (typeof itemQuantityLimitModeValues)[number];

export const itemStatusValues = ["active", "archived"] as const;
export type ItemStatus = (typeof itemStatusValues)[number];

export const itemCategoryInputSchema = z
  .enum(["ACCESS", "VOUCHER", "LOGISTICS", "EQUIPMENT", "MERCH", "OTHER"])
  .transform((value): ItemCategory => value.toLowerCase() as ItemCategory);

export const itemAssignmentScopeInputSchema = z
  .enum(["ATTENDEES", "ORDERS", "ATTENDEES_AND_ORDERS", "OPERATIONAL"])
  .transform(
    (value): ItemAssignmentScope => value.toLowerCase() as ItemAssignmentScope,
  );

export const itemAppliesToModeInputSchema = z
  .enum(["SPECIFIC_DATES", "NOT_DATE_SPECIFIC"])
  .transform(
    (value): ItemAppliesToMode => value.toLowerCase() as ItemAppliesToMode,
  );

export const itemQuantityLimitModeInputSchema = z
  .enum(["UNLIMITED", "TOTAL", "PER_DATE"])
  .transform(
    (value): ItemQuantityLimitMode =>
      value.toLowerCase() as ItemQuantityLimitMode,
  );

export const itemStatusInputSchema = z
  .enum(["ACTIVE", "ARCHIVED"])
  .transform((value): ItemStatus => value.toLowerCase() as ItemStatus);
