import type { CatalogItem } from "../item.types";

export type AddItemSelection = {
  item: CatalogItem;
  eventDateId: string | null;
  quantity: number;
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

/** Total units across the staged selections — the CTA's count. */
export const addItemsUnitCount = (
  selections: readonly AddItemSelection[],
): number => selections.reduce((sum, entry) => sum + entry.quantity, 0);
