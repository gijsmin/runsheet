export const readStringParam = (value: unknown): string | undefined =>
  typeof value === "string" && value.length > 0 ? value : undefined;

export const readEnumParam = <TValue extends string>(
  value: unknown,
  allowed: readonly TValue[],
): TValue | undefined =>
  typeof value === "string" && allowed.includes(value as TValue)
    ? (value as TValue)
    : undefined;

export const readCsvParam = (value: unknown): string[] => {
  if (typeof value !== "string") return [];
  const seen = new Set<string>();
  const values: string[] = [];
  for (const item of value.split(",")) {
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    values.push(trimmed);
  }
  return values;
};
