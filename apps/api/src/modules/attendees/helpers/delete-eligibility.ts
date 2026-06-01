/**
 * An attendee is soft-deletable ONLY when it has no meaningful history (spec
 * 0029 §State Transitions / §Validation Rules): no activity beyond
 * `attendee.created` and no non-deleted assigned items. Anything with history
 * must be Declined instead. Pure predicate over the two counts the resolver
 * gathers, so the rule is unit-pinnable independent of the database.
 */
export const isAttendeeSoftDeletable = (counts: {
  nonCreationActivityCount: number;
  activeAssignedItemCount: number;
}): boolean =>
  counts.nonCreationActivityCount === 0 && counts.activeAssignedItemCount === 0;
