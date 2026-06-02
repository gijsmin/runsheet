import type {
  ItemDateScope,
  PerDateLimitEntry,
} from "@/modules/items/components/types";
import type { PerDateRow } from "@/modules/items/lib/item-rule-form";

export type PerDateLimitErrorKey =
  | "items.rules.limits.perDateInvalidZero"
  | "items.rules.limits.perDateInvalidValue";

export const perDateLimitErrorKey = ({
  dateScope,
  selectedDateIds,
  perDateLimits,
}: {
  dateScope: ItemDateScope;
  selectedDateIds: string[];
  perDateLimits: ReadonlyArray<PerDateLimitEntry>;
}): PerDateLimitErrorKey | undefined => {
  const allowed = dateScope === "all" ? null : new Set(selectedDateIds);
  const invalid = perDateLimits.find((entry) => {
    const inScope = allowed === null || allowed.has(entry.eventDateId);
    if (!inScope) return false;
    return !Number.isSafeInteger(entry.limit) || entry.limit <= 0;
  });

  if (!invalid) return undefined;
  return invalid.limit === 0
    ? "items.rules.limits.perDateInvalidZero"
    : "items.rules.limits.perDateInvalidValue";
};

export const updatePerDateLimitEntry = ({
  perDateLimits,
  eventDateId,
  rawValue,
}: {
  perDateLimits: ReadonlyArray<PerDateLimitEntry>;
  eventDateId: string;
  rawValue: string;
}): PerDateLimitEntry[] => {
  const digits = rawValue.replace(/[^0-9]/g, "");
  const parsed = digits === "" ? 0 : Number(digits);
  const next = perDateLimits.filter(
    (entry) => entry.eventDateId !== eventDateId,
  );

  if (Number.isSafeInteger(parsed) && parsed > 0) {
    next.push({ eventDateId, limit: parsed });
  }

  return next;
};

export const sumPerDateCapacity = (
  rows: ReadonlyArray<Pick<PerDateRow, "inputValue">>,
): number =>
  rows.reduce((sum, row) => {
    const value = Number(row.inputValue);
    if (!Number.isSafeInteger(value) || value <= 0) return sum;
    return sum + value;
  }, 0);
