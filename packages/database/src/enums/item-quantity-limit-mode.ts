export const itemQuantityLimitModeValues = [
  "unlimited",
  "total",
  "per_date",
] as const;
export type ItemQuantityLimitMode =
  (typeof itemQuantityLimitModeValues)[number];
