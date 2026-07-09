export const orderStatusValues = [
  "draft",
  "sent",
  "submitted",
  "changes_requested",
  "approved",
  "declined",
  "closed",
] as const;
export type OrderStatus = (typeof orderStatusValues)[number];

export const orderApprovalModeValues = [
  "auto_approval",
  "manual_review",
] as const;
export type OrderApprovalMode = (typeof orderApprovalModeValues)[number];

/**
 * Request scope shared by order item allocations and assigned-item request
 * rows: `attendee` rows attach to a person, `order` rows attach to the
 * order/company with no attendee (spec 0032 D1).
 */
export const itemRequestScopeValues = ["attendee", "order"] as const;
export type ItemRequestScope = (typeof itemRequestScopeValues)[number];
