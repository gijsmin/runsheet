/** Returns a collision-free duplicate role name using the spec's copy suffix. */
export const getDuplicateRoleName = (
  sourceName: string,
  existingNames: readonly string[],
): string => {
  const occupied = new Set(
    existingNames.map((name) => name.trim().toLocaleLowerCase()),
  );
  const baseName = sourceName.trim();
  let index = 1;

  while (true) {
    const suffix = index === 1 ? " (copy)" : ` (copy ${index})`;
    const candidate = `${baseName}${suffix}`;
    if (!occupied.has(candidate.toLocaleLowerCase())) return candidate;
    index += 1;
  }
};
