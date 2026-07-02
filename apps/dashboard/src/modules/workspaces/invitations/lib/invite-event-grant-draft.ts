export type InviteEventGrantDraftRow = {
  eventId: string;
  roleId: string;
};

/** Appends a grant row to the draft. No-ops when the row would create a duplicate. */
export const addGrantToDraft = (
  draft: readonly InviteEventGrantDraftRow[],
  grant: InviteEventGrantDraftRow,
): InviteEventGrantDraftRow[] => {
  const duplicate = draft.some(
    (row) => row.eventId === grant.eventId && row.roleId === grant.roleId,
  );
  return duplicate ? [...draft] : [...draft, grant];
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
