export const itemAppliesToModeValues = [
  "specific_dates",
  "not_date_specific",
] as const;
export type ItemAppliesToMode = (typeof itemAppliesToModeValues)[number];
