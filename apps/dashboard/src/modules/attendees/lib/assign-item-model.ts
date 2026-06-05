import type {
  AssignSpec,
  NewCopyStatus,
} from "@/modules/attendees/lib/assigned-items-orchestration";
import type { AssignableItemOption } from "@/modules/attendees/lib/assigned-items-types";

/**
 * Pure state model for the single-item assign dialog. The dialog holds this
 * shape in React state; every count/validity/spec derivation lives here so it
 * can be unit-tested without rendering. Exactly one quantity model is live at a
 * time: a uniform `quantity`, or the per-date `perDateQuantities` map (only when
 * per-date mode is on AND more than one date is selected). A no-date item maps
 * to the single `[null]` date so the same helpers cover every shape.
 */
export type AssignItemSelection = {
  item: AssignableItemOption | null;
  dateIds: readonly string[];
  quantity: number;
  perDateMode: boolean;
  perDateQuantities: Readonly<Record<string, number>>;
};

/** True when the item is date-specific and actually has dates to choose from. */
export const selectionSupportsDates = (
  item: AssignableItemOption | null,
): boolean => Boolean(item?.supportsDates && item.dates.length > 0);

/**
 * The single implied date when a date-specific item has exactly one valid date
 * (shown read-only, always counted), else null.
 */
export const loneDateId = (item: AssignableItemOption | null): string | null =>
  selectionSupportsDates(item) && item && item.dates.length === 1
    ? (item.dates[0]?.id ?? null)
    : null;

/**
 * The dates the assignment resolves to: `[null]` for a no-date item, the lone
 * implied date, or the explicitly selected date ids.
 */
export const resolveEffectiveDateIds = (
  item: AssignableItemOption | null,
  dateIds: readonly string[],
): (string | null)[] => {
  if (!selectionSupportsDates(item)) return [null];
  const lone = loneDateId(item);
  if (lone) return [lone];
  return [...dateIds];
};

/** Per-date quantities only apply with per-date mode on AND 2+ dates selected. */
export const isPerDateActive = (selection: AssignItemSelection): boolean =>
  selection.perDateMode && selection.dateIds.length > 1;

/** Quantity for one effective date: the per-date value when active, else uniform. */
export const quantityFor = (
  selection: AssignItemSelection,
  id: string | null,
): number =>
  isPerDateActive(selection) && id !== null
    ? (selection.perDateQuantities[id] ?? selection.quantity)
    : selection.quantity;

/** A selection is assignable once an item, a positive quantity, and (for date
 * items) at least one date are chosen. */
export const isSelectionValid = (selection: AssignItemSelection): boolean => {
  if (selection.item === null || selection.quantity <= 0) return false;
  if (!selectionSupportsDates(selection.item)) return true;
  return resolveEffectiveDateIds(selection.item, selection.dateIds).length > 0;
};

/** Total copies the selection will create (0 when invalid → never "Assign 0"). */
export const computeAssignCount = (selection: AssignItemSelection): number => {
  if (!isSelectionValid(selection)) return 0;
  return resolveEffectiveDateIds(selection.item, selection.dateIds).reduce(
    (sum, id) => sum + quantityFor(selection, id),
    0,
  );
};

/** One `assignItem` spec per effective date (no specs when invalid). */
export const buildAssignSpecs = (
  selection: AssignItemSelection,
  status: NewCopyStatus,
): AssignSpec[] => {
  const { item } = selection;
  if (item === null || !isSelectionValid(selection)) return [];
  return resolveEffectiveDateIds(item, selection.dateIds).map((id) => ({
    itemId: item.id,
    eventDateId: id,
    quantity: quantityFor(selection, id),
    status,
  }));
};

/** Seed a per-date map from the uniform quantity when entering per-date mode. */
export const seedPerDate = (
  dateIds: readonly string[],
  quantity: number,
): Record<string, number> =>
  Object.fromEntries(dateIds.map((id) => [id, quantity]));

/** Derive a uniform quantity from the first selected date's per-date value when
 * leaving per-date mode (falls back to the current uniform quantity). */
export const deriveUniformFromPerDate = (
  dateIds: readonly string[],
  perDateQuantities: Readonly<Record<string, number>>,
  fallback: number,
): number => {
  const first = dateIds[0];
  return first ? (perDateQuantities[first] ?? fallback) : fallback;
};

/** Re-seed the per-date map for a new date selection: keep existing entries,
 * default new dates to the uniform quantity, drop removed dates. */
export const syncPerDate = (
  nextDateIds: readonly string[],
  perDateQuantities: Readonly<Record<string, number>>,
  quantity: number,
): Record<string, number> => {
  const next: Record<string, number> = {};
  for (const id of nextDateIds) next[id] = perDateQuantities[id] ?? quantity;
  return next;
};
