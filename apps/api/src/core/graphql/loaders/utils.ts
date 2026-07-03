import DataLoader from "dataloader";

const mapById = <T extends { id: string }>(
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

/** Batches count-by-id lookups: `getKey(row) -> row.count`; missing keys resolve to `0`. */
export const createCountByIdLoader = <T extends { count: number }>(
  loadRows: (keys: string[]) => Promise<readonly T[]>,
  getKey: (row: T) => string,
): DataLoader<string, number> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const counts = new Map(
      (await loadRows(keys)).map((row) => [getKey(row), row.count]),
    );
    return keys.map((id) => counts.get(id) ?? 0);
  });

const groupBy = <T, K extends string>(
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

/**
 * Batches a one-to-many relation expressed through a join table: loads the link
 * rows for the parent keys, loads the children they reference, and returns each
 * parent's children (missing keys resolve to `[]`). Pass `compare` to sort each
 * parent's children; otherwise link order is preserved.
 */
export const createJoinTableLoader = <
  Link,
  Child extends { id: string },
>(opts: {
  listLinks: (parentIds: string[]) => Promise<readonly Link[]>;
  loadChildren: (childIds: string[]) => Promise<readonly Child[]>;
  parentIdOf: (link: Link) => string;
  childIdOf: (link: Link) => string;
  compare?: (a: Child, b: Child) => number;
}): DataLoader<string, Child[]> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const links = await opts.listLinks(keys);
    const childIds = [...new Set(links.map(opts.childIdOf))];
    const childrenById = mapById(await opts.loadChildren(childIds));
    const linksByParent = groupBy(links, opts.parentIdOf);
    return keys.map((id) => {
      const children = (linksByParent.get(id) ?? [])
        .map((link) => childrenById.get(opts.childIdOf(link)))
        .filter((child): child is Child => child !== undefined);
      return opts.compare ? children.sort(opts.compare) : children;
    });
  });
