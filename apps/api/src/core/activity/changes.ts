/** Shape of activity-log changes metadata: per-field `{ from, to }` pairs. */
export type ChangedFields = Record<string, { from: unknown; to: unknown }>;

/** Computes per-field diffs between a stored row and a normalized patch. */
export const diffFields = <T extends object>(
  prev: T,
  patch: Partial<T>,
): ChangedFields => {
  const changes: ChangedFields = {};
  for (const field of Object.keys(patch) as Array<keyof T>) {
    const to = patch[field];
    const from = prev[field];
    if (!sameValue(from, to)) changes[String(field)] = { from, to };
  }
  return changes;
};

const sameValue = (left: unknown, right: unknown): boolean => {
  if (left instanceof Date && right instanceof Date) {
    return left.getTime() === right.getTime();
  }
  return Object.is(left, right);
};
