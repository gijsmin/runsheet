/** Matches trimmed, case-insensitive query text against nullable string values. */
export const matchesTextSearch = (
  values: readonly (string | null | undefined)[],
  search: string,
): boolean => {
  const query = search.trim().toLowerCase();
  if (!query) return true;
  return values.some((value) => value?.toLowerCase().includes(query) ?? false);
};
