/**
 * Collapses the per-unit assigned-item activity rows the backend records (one
 * row per assigned unit) into a single grouped row per mutation operation, so the
 * Activity tab reads "added 2× Weekend Ticket · Weekend" instead of two identical
 * rows.
 *
 * Only *adjacent* rows that share the same `group_id` + `type` + `item_id` +
 * `event_date_id` collapse — never a time-window heuristic. The shared `group_id`
 * (one per backend operation) makes grouping unambiguous; old rows recorded
 * before the `group_id`/`item_name` snapshot landed have no `group_id`, so they
 * never group and always render via their own fallback.
 *
 * The grouped row reuses the first unit's row (and its id) and records the unit
 * count in `metadata.quantity`; the activity formatter reads that to render `N×`.
 */

type GroupableActivityRow = {
  id: string;
  type: string;
  metadata: unknown;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Grouping key for an assigned-item row, or null when the row must never group
 * (non-assigned-item rows, or legacy rows missing a `group_id`).
 */
const groupKey = (row: GroupableActivityRow): string | null => {
  if (!row.type.startsWith("assigned_item.")) return null;
  const metadata = isRecord(row.metadata) ? row.metadata : {};
  const groupId =
    typeof metadata.group_id === "string" ? metadata.group_id : null;
  if (!groupId) return null;
  const itemId = typeof metadata.item_id === "string" ? metadata.item_id : "";
  const eventDateId =
    typeof metadata.event_date_id === "string" ? metadata.event_date_id : "";
  return `${groupId}|${row.type}|${itemId}|${eventDateId}`;
};

const withQuantity = <T extends GroupableActivityRow>(
  row: T,
  quantity: number,
): T => ({
  ...row,
  metadata: {
    ...(isRecord(row.metadata) ? row.metadata : {}),
    quantity,
  },
});

/**
 * Returns the rows with adjacent same-operation assigned-item units collapsed
 * into one row carrying `metadata.quantity`. Order is preserved; every grouped
 * (or single) assigned-item row carries a `quantity`, so the formatter renders
 * consistently. A group split across a pagination boundary counts only the
 * loaded units (acceptable vs realistic quantities and the page size).
 */
export const groupAssignedItemActivity = <T extends GroupableActivityRow>(
  rows: readonly T[],
): T[] => {
  const out: T[] = [];
  let lastKey: string | null = null;
  let lastCount = 0;

  for (const row of rows) {
    const key = groupKey(row);
    if (key !== null && key === lastKey) {
      lastCount += 1;
      out[out.length - 1] = withQuantity(out[out.length - 1] as T, lastCount);
      continue;
    }
    if (key !== null) {
      lastKey = key;
      lastCount = 1;
      out.push(withQuantity(row, 1));
      continue;
    }
    lastKey = null;
    lastCount = 0;
    out.push(row);
  }

  return out;
};
