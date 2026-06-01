export const itemStatusValues = ["active", "archived"] as const;
export type ItemStatus = (typeof itemStatusValues)[number];
