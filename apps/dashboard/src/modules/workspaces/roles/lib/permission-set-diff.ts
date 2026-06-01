export type PermissionSetDiffInput = {
  savedPermissionKeys: readonly string[];
  pendingPermissionKeys: readonly string[];
};

export type PermissionSetDiff = {
  added: string[];
  removed: string[];
  final: string[];
};

/** Builds the replace-set payload and user-facing diff for permission edits. */
export const buildPermissionSetDiff = ({
  savedPermissionKeys,
  pendingPermissionKeys,
}: PermissionSetDiffInput): PermissionSetDiff => {
  const saved = new Set(savedPermissionKeys);
  const pending = uniqueInOrder(pendingPermissionKeys);
  const pendingSet = new Set(pending);

  return {
    added: pending.filter((key) => !saved.has(key)),
    removed: savedPermissionKeys.filter((key) => !pendingSet.has(key)),
    final: pending,
  };
};

const uniqueInOrder = (keys: readonly string[]): string[] => {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const key of keys) {
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(key);
  }
  return result;
};
