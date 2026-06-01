export const mapById = <T extends { id: string }>(
  rows: readonly T[],
): Map<string, T> => new Map(rows.map((row) => [row.id, row]));

export const groupBy = <T, K extends string>(
  rows: readonly T[],
  getKey: (row: T) => K,
): Map<K, T[]> => {
  const grouped = new Map<K, T[]>();
  for (const row of rows) {
    const key = getKey(row);
    const arr = grouped.get(key) ?? [];
    arr.push(row);
    grouped.set(key, arr);
  }
  return grouped;
};
