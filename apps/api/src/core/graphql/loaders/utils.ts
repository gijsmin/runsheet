import DataLoader from "dataloader";

export const mapById = <T extends { id: string }>(
  rows: readonly T[],
): Map<string, T> => new Map(rows.map((row) => [row.id, row]));

export const createNullableByIdLoader = <T extends { id: string }>(
  loadRows: (ids: string[]) => Promise<readonly T[]>,
): DataLoader<string, T | null> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await loadRows(keys);
    const byId = mapById(rows);
    return keys.map((id) => byId.get(id) ?? null);
  });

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

/** Batches one-to-many lookups: rows grouped by `getKey`; missing keys resolve to `[]`. */
export const createGroupedLoader = <T>(
  loadRows: (keys: string[]) => Promise<readonly T[]>,
  getKey: (row: T) => string,
): DataLoader<string, T[]> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const grouped = groupBy(await loadRows(keys), getKey);
    return keys.map((id) => grouped.get(id) ?? []);
  });
