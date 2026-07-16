import type { CatalogItem } from "../item.types";

export type AddItemSelection = {
  item: CatalogItem;
  eventDateId: string | null;
  quantity: number;
};

/**
 * One staged quantity per (item, event date) — the sheet's draft state. The
 * key convention matches the grouping/usage keys (`itemId:eventDateId`, empty
 * date part for event-wide), so drafts survive switching the assigning date.
 */
export type SelectionKey = string;

export const selectionKey = (
  itemId: string,
  eventDateId: string | null,
): SelectionKey => `${itemId}:${eventDateId ?? ""}`;

const parseSelectionKey = (
  key: SelectionKey,
): { itemId: string; eventDateId: string | null } => {
  const separator = key.indexOf(":");
  const itemId = key.slice(0, separator);
  const datePart = key.slice(separator + 1);
  return { itemId, eventDateId: datePart === "" ? null : datePart };
};

/** Materializes drafts into submit selections, in stable catalog order. */
export const toSelections = (
  drafts: ReadonlyMap<SelectionKey, number>,
  catalog: readonly CatalogItem[],
): readonly AddItemSelection[] => {
  const itemById = new Map(catalog.map((item) => [item.id, item]));
  const selections: AddItemSelection[] = [];
  for (const [key, quantity] of drafts) {
    if (quantity <= 0) continue;
    const { itemId, eventDateId } = parseSelectionKey(key);
    const item = itemById.get(itemId);
    if (!item) continue;
    selections.push({ item, eventDateId, quantity });
  }
  const order = new Map(catalog.map((item, index) => [item.id, index]));
  return selections.sort(
    (a, b) => (order.get(a.item.id) ?? 0) - (order.get(b.item.id) ?? 0),
  );
};

/** Units staged for one assigning date — the date menu's trailing count. */
export const selectedUnitsForDate = (
  drafts: ReadonlyMap<SelectionKey, number>,
  eventDateId: string | null,
): number => {
  let total = 0;
  for (const [key, quantity] of drafts) {
    if (parseSelectionKey(key).eventDateId === eventDateId) total += quantity;
  }
  return total;
};

/** Naive display plural — catalog names are singular ("Meal voucher"). */
const pluralName = (name: string, count: number): string =>
  count === 1 || name.endsWith("s") ? name : `${name}s`;

/** Footer recap: "1 Day crew pass · 3 Meal vouchers · 2 Drink tokens". */
export const addItemsSummary = (
  selections: readonly AddItemSelection[],
): string =>
  selections
    .map(
      (selection) =>
        `${selection.quantity} ${pluralName(selection.item.name, selection.quantity)}`,
    )
    .join(" · ");

/**
 * Footer recap grouped per scope. A single scope reads exactly like the old
 * one-line summary; several scopes get one prefixed line each, dates in event
 * order. Event-wide items get their own "Full event" line rather than riding
 * on whichever date happened to be active — they are not scoped to it.
 */
export const perDateSummaryLines = (
  selections: readonly AddItemSelection[],
  dateOrder: readonly string[],
  dateLabel: (id: string) => string,
): readonly string[] => {
  const byScope = new Map<string | null, AddItemSelection[]>();
  for (const selection of selections) {
    const existing = byScope.get(selection.eventDateId);
    if (existing) existing.push(selection);
    else byScope.set(selection.eventDateId, [selection]);
  }
  if (byScope.size === 0) return [];
  const scopes: (string | null)[] = [
    ...dateOrder.filter((dateId) => byScope.has(dateId)),
    ...(byScope.has(null) ? [null] : []),
  ];
  if (byScope.size === 1) {
    const only = scopes[0];
    return only === undefined ? [] : [addItemsSummary(byScope.get(only) ?? [])];
  }
  return scopes.map((scope) => {
    const label = scope === null ? "Full event" : dateLabel(scope);
    return `${label} · ${addItemsSummary(byScope.get(scope) ?? [])}`;
  });
};

/** Total units across the staged selections — the CTA's count. */
export const addItemsUnitCount = (
  selections: readonly AddItemSelection[],
): number => selections.reduce((sum, entry) => sum + entry.quantity, 0);
