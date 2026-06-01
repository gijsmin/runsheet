/** Shape of activity-log changes metadata: per-field `{ from, to }` pairs. */
export type ChangedFields = Record<string, { from: unknown; to: unknown }>;

/** Computes per-field diffs between a stored row and a normalized patch. */
export const diffFields = <T extends object>(
  prev: T,
  patch: Partial<T>,
): ChangedFields => {
  const changes: ChangedFields = {};
  const prevRecord = prev as Record<string, unknown>;
  const patchRecord = patch as Record<string, unknown>;
  for (const field of Object.keys(patchRecord)) {
    const to = patchRecord[field];
    const from = prevRecord[field];
    if (!sameValue(from, to)) changes[field] = { from, to };
  }
  return changes;
};

const sameValue = (left: unknown, right: unknown): boolean => {
  if (left instanceof Date && right instanceof Date) {
    return left.getTime() === right.getTime();
  }
  return Object.is(left, right);
};
