export const toggleWorkspaceActivityFilterValue = (
  values: readonly string[],
  value: string,
): string[] =>
  values.includes(value)
    ? values.filter((candidate) => candidate !== value)
    : [...values, value];
