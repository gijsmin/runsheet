export const attendeeStatusValues = [
  "pending",
  "approved",
  "declined",
] as const;
export type AttendeeStatus = (typeof attendeeStatusValues)[number];

/**
 * Canonical MVP source set. The 0029 internal slice only ever writes `internal`;
 * `order_portal` is stored now for the future order-portal submission path.
 */
export const attendeeSourceValues = ["internal", "order_portal"] as const;
export type AttendeeSource = (typeof attendeeSourceValues)[number];

/**
 * Full assigned-item domain status set, stored now for forward-compat. The 0029
 * slice only sets `approved` (internal assign) and soft-deletes on remove; the
 * request/approve/decline/revoke transitions are reserved for later specs.
 */
export const assignedItemStatusValues = [
  "pending",
  "approved",
  "declined",
  "revoked",
] as const;
export type AssignedItemStatus = (typeof assignedItemStatusValues)[number];
