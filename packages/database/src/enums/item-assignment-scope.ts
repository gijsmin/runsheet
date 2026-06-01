export const itemAssignmentScopeValues = [
  "attendees",
  "orders",
  "attendees_and_orders",
  "operational",
] as const;
export type ItemAssignmentScope = (typeof itemAssignmentScopeValues)[number];
