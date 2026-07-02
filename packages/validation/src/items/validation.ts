import type { z } from "zod";
import type { ItemAppliesToMode, ItemQuantityLimitMode } from "./enums";

export const duplicateIndexes = <T extends string | number>(
  values: readonly T[],
): number[] => {
  const seen = new Set<T>();
  const duplicates: number[] = [];
  for (let index = 0; index < values.length; index++) {
    const value = values[index];
    if (value === undefined) continue;
    if (seen.has(value)) duplicates.push(index);
    seen.add(value);
  }
  return duplicates;
};

export const validateItemDateScope = (
  value: {
    appliesToMode?: ItemAppliesToMode | undefined;
    eventDateIds?: string[] | undefined;
  },
  ctx: z.RefinementCtx,
): void => {
  if (value.appliesToMode === undefined) return;

  const eventDateIds = value.eventDateIds ?? [];
  for (const index of duplicateIndexes(eventDateIds)) {
    ctx.addIssue({
      code: "custom",
      path: ["eventDateIds", index],
      message: "Event date ids must be unique",
    });
  }

  if (value.appliesToMode === "specific_dates" && eventDateIds.length === 0) {
    ctx.addIssue({
      code: "custom",
      path: ["eventDateIds"],
      message: "specific_dates requires at least one event date id",
    });
  }

  if (value.appliesToMode === "not_date_specific" && eventDateIds.length > 0) {
    ctx.addIssue({
      code: "custom",
      path: ["eventDateIds"],
      message: "not_date_specific items cannot include event date ids",
    });
  }
};

export const validateGuestlistIds = (
  value: { guestlistIds?: string[] | undefined },
  ctx: z.RefinementCtx,
): void => {
  const guestlistIds = value.guestlistIds ?? [];
  for (const index of duplicateIndexes(guestlistIds)) {
    ctx.addIssue({
      code: "custom",
      path: ["guestlistIds", index],
      message: "Guestlist ids must be unique",
    });
  }
};

/**
 * Enforces internal consistency between `quantityLimitMode` and `quantityLimit`.
 * Only runs when `quantityLimitMode` is explicitly supplied — when it's omitted,
 * the resolver derives it from the limit. `per_date` is intentionally left
 * unconstrained: the persisted semantics are not yet pinned.
 */
export const validateItemQuantityLimit = (
  value: {
    quantityLimitMode?: ItemQuantityLimitMode | undefined;
    quantityLimit?: number | null | undefined;
  },
  ctx: z.RefinementCtx,
): void => {
  const mode = value.quantityLimitMode;
  if (mode === undefined) return;

  const limit = value.quantityLimit;
  const limitProvided = limit !== null && limit !== undefined;

  if (mode === "unlimited" && limitProvided) {
    ctx.addIssue({
      code: "custom",
      path: ["quantityLimit"],
      message: "unlimited mode cannot include a quantityLimit",
    });
    return;
  }

  if (mode === "total" && !limitProvided) {
    ctx.addIssue({
      code: "custom",
      path: ["quantityLimit"],
      message: "total mode requires a positive quantityLimit",
    });
  }
};

/**
 * Items mutation path only: when both `appliesToMode` and `eventDateIds` are
 * supplied, reject any client value that disagrees with the derived value
 * (empty `eventDateIds` -> `not_date_specific`, non-empty -> `specific_dates`).
 * Event setup uses its own indices-based rules and is untouched.
 */
export const validateItemsPathDateConflict = (
  value: {
    appliesToMode?: ItemAppliesToMode | undefined;
    eventDateIds?: string[] | undefined;
  },
  ctx: z.RefinementCtx,
): void => {
  if (value.appliesToMode === undefined) return;
  if (value.eventDateIds === undefined) return;

  const derived: ItemAppliesToMode =
    value.eventDateIds.length === 0 ? "not_date_specific" : "specific_dates";
  if (value.appliesToMode !== derived) {
    ctx.addIssue({
      code: "custom",
      path: ["appliesToMode"],
      message:
        "appliesToMode must match eventDateIds (empty -> not_date_specific, non-empty -> specific_dates)",
    });
  }
};

/**
 * Rejects `perDateLimits` when `quantityLimitMode` is supplied but is not
 * `per_date`. When `perDateLimits` is omitted, no constraint applies. Also
 * rejects duplicate `eventDateId` entries inside the array.
 */
export const validateItemPerDateLimits = (
  value: {
    quantityLimitMode?: ItemQuantityLimitMode | undefined;
    perDateLimits?:
      | ReadonlyArray<{ eventDateId: string; limit: number }>
      | undefined;
  },
  ctx: z.RefinementCtx,
): void => {
  if (value.perDateLimits === undefined) return;

  if (
    value.quantityLimitMode !== undefined &&
    value.quantityLimitMode !== "per_date"
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["perDateLimits"],
      message:
        "perDateLimits is only allowed when quantityLimitMode is per_date",
    });
    return;
  }

  const seen = new Set<string>();
  for (let index = 0; index < value.perDateLimits.length; index++) {
    const id = value.perDateLimits[index]?.eventDateId;
    if (!id) continue;
    if (seen.has(id)) {
      ctx.addIssue({
        code: "custom",
        path: ["perDateLimits", index, "eventDateId"],
        message: "Per-date limit event date ids must be unique",
      });
    }
    seen.add(id);
  }
};
