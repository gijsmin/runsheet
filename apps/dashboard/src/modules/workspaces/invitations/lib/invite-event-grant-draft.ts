export type InviteEventGrantDraftRow = {
  eventId: string;
  roleId: string;
};

/** Returns true when the (eventId, roleId) pair already appears in the draft. */
export const draftContainsGrant = (
  draft: readonly InviteEventGrantDraftRow[],
  grant: InviteEventGrantDraftRow,
): boolean =>
  draft.some(
    (row) => row.eventId === grant.eventId && row.roleId === grant.roleId,
  );

/** Appends a grant row to the draft. No-ops when the row would create a duplicate. */
export const addGrantToDraft = (
  draft: readonly InviteEventGrantDraftRow[],
  grant: InviteEventGrantDraftRow,
): InviteEventGrantDraftRow[] => {
  if (draftContainsGrant(draft, grant)) return [...draft];
  return [...draft, grant];
};

/** Removes the entry at the given index. Out-of-range indexes return the draft unchanged. */
export const removeGrantFromDraftAt = (
  draft: readonly InviteEventGrantDraftRow[],
  index: number,
): InviteEventGrantDraftRow[] => {
  if (index < 0 || index >= draft.length) return [...draft];
  return [...draft.slice(0, index), ...draft.slice(index + 1)];
};

/**
 * Sets `roleId` on the entry at the given index. Out-of-range indexes
 * return the draft unchanged. Other rows are left intact.
 */
export const setGrantRoleAt = (
  draft: readonly InviteEventGrantDraftRow[],
  index: number,
  nextRoleId: string,
): InviteEventGrantDraftRow[] =>
  draft.map((row, currentIndex) =>
    currentIndex === index ? { ...row, roleId: nextRoleId } : row,
  );

/** Returns the set of eventIds already present in the draft. */
export const eventIdsInDraft = (
  draft: readonly InviteEventGrantDraftRow[],
): Set<string> => new Set(draft.map((row) => row.eventId));
