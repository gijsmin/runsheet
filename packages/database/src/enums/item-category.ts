export const itemCategoryValues = [
  "access",
  "voucher",
  "logistics",
  "equipment",
  "merch",
  "other",
] as const;
export type ItemCategory = (typeof itemCategoryValues)[number];
