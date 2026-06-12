export const toggleWorkspaceActivityFilterValue = (
  values: readonly string[],
  value: string,
): string[] =>
  values.includes(value)
    ? values.filter((candidate) => candidate !== value)
    : [...values, value];

export const splitWorkspaceActivityFilterChipLabel = (
  label: string,
  fallbackPrefix: string,
): { prefix: string; value: string } => {
  const separator = label.indexOf(": ");
  if (separator === -1) return { prefix: fallbackPrefix, value: label };
  return {
    prefix: label.slice(0, separator),
    value: label.slice(separator + 2),
  };
};
