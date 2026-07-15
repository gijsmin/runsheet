/**
 * The server throws on `Attendee.assignedItems` for a viewer holding neither of
 * these — it does not return an empty list — so this decides whether a request
 * may select the field at all. `item.assign` implies read: you cannot assign
 * what you cannot see.
 */
export const canReadItems = (permissions: readonly string[]): boolean =>
  permissions.includes("item.view") || permissions.includes("item.assign");
