import type { ItemQuantityLimitMode } from "@/modules/items/components/types";

export const quantityLimitDraftToInput = (
  draft: string,
): { ok: true; value: number | null } | { ok: false } => {
  const trimmed = draft.trim();
  if (trimmed.length === 0) return { ok: true, value: null };
  if (!/^\d+$/.test(trimmed)) return { ok: false };
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value) || value < 1) return { ok: false };
  return { ok: true, value };
};

export type ItemQuantityLimitValidation =
  | { ok: true; quantityLimit: number | null }
  | { ok: false; reason: "total_requires_positive_limit" };

/**
 * Returns the backend-valid `(mode, quantityLimit)` pair for an item draft, or
 * a typed reason when the pair is inconsistent. Mirrors the server-side
 * refinement on `createItemInputSchema` / `updateItemInputSchema`.
 *
 * - `UNLIMITED` forces `quantityLimit` to `null` — drops any stale numeric
 *   value left over from a previous mode.
 * - `TOTAL` requires a positive integer; otherwise the validation fails.
 * - `PER_DATE` passes the limit through unchanged (persisted semantics not
 *   yet pinned).
 */
export const validateItemQuantityLimitForSubmit = (
  mode: ItemQuantityLimitMode,
  quantityLimit: number | null,
): ItemQuantityLimitValidation => {
  if (mode === "UNLIMITED") {
    return { ok: true, quantityLimit: null };
  }
  if (mode === "TOTAL") {
    if (
      quantityLimit === null ||
      !Number.isSafeInteger(quantityLimit) ||
      quantityLimit < 1
    ) {
      return { ok: false, reason: "total_requires_positive_limit" };
    }
    return { ok: true, quantityLimit };
  }
  return { ok: true, quantityLimit };
};
