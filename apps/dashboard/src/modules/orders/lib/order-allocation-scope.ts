/** Client mirror of the `ItemAssignmentScope` SDL enum; alignment asserted in the config tab. */
export type ItemAssignmentScopeValue =
  | "ATTENDEES"
  | "ORDERS"
  | "ATTENDEES_AND_ORDERS"
  | "OPERATIONAL";

/** Client mirror of the `ItemRequestScope` SDL enum. */
export type OrderAllocationScope = "ATTENDEE" | "ORDER";

/**
 * Allocation scopes an item's `assignment_scope` permits (spec 0032 §Data
 * Model): attendees→attendee rows only, orders→order rows only, both→both,
 * operational→not allocatable to partners at all.
 */
export const allowedAllocationScopes = (
  assignmentScope: ItemAssignmentScopeValue,
): readonly OrderAllocationScope[] => {
  switch (assignmentScope) {
    case "ATTENDEES":
      return ["ATTENDEE"];
    case "ORDERS":
      return ["ORDER"];
    case "ATTENDEES_AND_ORDERS":
      return ["ATTENDEE", "ORDER"];
    case "OPERATIONAL":
      return [];
  }
};
