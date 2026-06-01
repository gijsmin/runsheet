export type IdDiff = {
  added: string[];
  removed: string[];
};

export const diffIds = (
  currentIds: readonly string[],
  nextIds: readonly string[],
): IdDiff => {
  const current = new Set(currentIds);
  const next = new Set(nextIds);
  return {
    added: nextIds.filter((id) => !current.has(id)),
    removed: currentIds.filter((id) => !next.has(id)),
  };
};

export const idDiffHasChanges = (diff: IdDiff): boolean =>
  diff.added.length > 0 || diff.removed.length > 0;
