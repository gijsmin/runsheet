import { z } from "zod";

export const itemCategoryValues = [
  "access",
  "voucher",
  "logistics",
  "equipment",
  "merch",
  "other",
] as const;
export type ItemCategory = (typeof itemCategoryValues)[number];

export const itemAssignmentScopeValues = [
  "attendees",
  "orders",
  "attendees_and_orders",
  "operational",
] as const;
export type ItemAssignmentScope = (typeof itemAssignmentScopeValues)[number];

export const itemAppliesToModeValues = [
  "specific_dates",
  "not_date_specific",
] as const;
export type ItemAppliesToMode = (typeof itemAppliesToModeValues)[number];

export const itemQuantityLimitModeValues = [
  "unlimited",
  "total",
  "per_date",
] as const;
export type ItemQuantityLimitMode =
  (typeof itemQuantityLimitModeValues)[number];

export const itemStatusValues = ["active", "archived"] as const;
export type ItemStatus = (typeof itemStatusValues)[number];

const EVENT_DATE_IDS_MAX_LENGTH = 250;
const GUESTLIST_IDS_MAX_LENGTH = 250;
const ITEM_IDS_MAX_LENGTH = 250;
const PER_DATE_LIMITS_MAX_LENGTH = 250;

export const itemCategoryInputSchema = z
  .enum(["ACCESS", "VOUCHER", "LOGISTICS", "EQUIPMENT", "MERCH", "OTHER"])
  .transform((value): ItemCategory => value.toLowerCase() as ItemCategory);

export const itemAssignmentScopeInputSchema = z
  .enum(["ATTENDEES", "ORDERS", "ATTENDEES_AND_ORDERS", "OPERATIONAL"])
  .transform(
    (value): ItemAssignmentScope => value.toLowerCase() as ItemAssignmentScope,
  );

export const itemAppliesToModeInputSchema = z
  .enum(["SPECIFIC_DATES", "NOT_DATE_SPECIFIC"])
  .transform(
    (value): ItemAppliesToMode => value.toLowerCase() as ItemAppliesToMode,
  );

export const itemQuantityLimitModeInputSchema = z
  .enum(["UNLIMITED", "TOTAL", "PER_DATE"])
  .transform(
    (value): ItemQuantityLimitMode =>
      value.toLowerCase() as ItemQuantityLimitMode,
  );

export const itemStatusInputSchema = z
  .enum(["ACTIVE", "ARCHIVED"])
  .transform((value): ItemStatus => value.toLowerCase() as ItemStatus);

export const itemNameSchema = z.string().trim().min(1).max(80);

const trimmedNullableString = (maxLength: number) =>
  z
    .string()
    .trim()
    .transform((value) => (value.length === 0 ? null : value))
    .pipe(z.string().max(maxLength).nullable())
    .nullable();

export const itemDescriptionSchema = trimmedNullableString(500);

/**
 * Normalizes short or full hex item colors to uppercase `#RRGGBB`; blank input
 * clears the color.
 */
export const normalizeItemColor = (value: string): string | null => {
  const trimmed = value.trim().toUpperCase();
  if (trimmed.length === 0) return null;

  const short = /^#([A-F0-9])([A-F0-9])([A-F0-9])$/.exec(trimmed);
  if (short) {
    return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`;
  }

  return trimmed;
};

export const itemColorSchema = z
  .string()
  .trim()
  .transform((value) => normalizeItemColor(value))
  .pipe(
    z
      .string()
      .regex(/^#[A-F0-9]{6}$/, "color must be a #RGB or #RRGGBB hex color")
      .nullable(),
  )
  .nullable();

export const itemIconSchema = trimmedNullableString(40).pipe(
  z
    .string()
    .regex(/^[a-z][a-z0-9-]{0,39}$/, "icon must be a supported icon key")
    .nullable(),
);

export const itemQuantityLimitSchema = z
  .number()
  .finite()
  .int()
  .min(1)
  .nullable();

const eventDateIdsSchema = z.array(z.uuid()).max(EVENT_DATE_IDS_MAX_LENGTH);
const guestlistIdsSchema = z.array(z.uuid()).max(GUESTLIST_IDS_MAX_LENGTH);
const itemIdsSchema = z.array(z.uuid()).min(1).max(ITEM_IDS_MAX_LENGTH);

export const perDateLimitInputSchema = z
  .array(
    z.object({
      eventDateId: z.uuid(),
      limit: z.number().finite().int().positive(),
    }),
  )
  .max(PER_DATE_LIMITS_MAX_LENGTH);
export type PerDateLimitInput = z.infer<typeof perDateLimitInputSchema>[number];

const UPDATE_ITEM_FIELD_KEYS = [
  "name",
  "description",
  "category",
  "appliesToMode",
  "assignmentScope",
  "quantityLimitMode",
  "color",
  "icon",
  "quantityLimit",
  "eventDateIds",
  "guestlistIds",
  "perDateLimits",
] as const;

export const createItemInputSchema = z
  .object({
    name: itemNameSchema,
    description: itemDescriptionSchema.optional(),
    category: itemCategoryInputSchema,
    appliesToMode: itemAppliesToModeInputSchema,
    assignmentScope: itemAssignmentScopeInputSchema.optional(),
    quantityLimitMode: itemQuantityLimitModeInputSchema.optional(),
    color: itemColorSchema.optional(),
    icon: itemIconSchema.optional(),
    quantityLimit: itemQuantityLimitSchema.optional(),
    eventDateIds: eventDateIdsSchema.optional(),
    guestlistIds: guestlistIdsSchema.optional(),
    perDateLimits: perDateLimitInputSchema.optional(),
    eventDateIndices: z.never().optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    validateItemDateScope(value, ctx);
    validateItemsPathDateConflict(value, ctx);
    validateGuestlistIds(value, ctx);
    validateItemQuantityLimit(value, ctx);
    validateItemPerDateLimits(value, ctx);
  });

export type CreateItemInput = z.infer<typeof createItemInputSchema>;

export const updateItemInputSchema = z
  .object({
    name: itemNameSchema.optional(),
    description: itemDescriptionSchema.optional(),
    category: itemCategoryInputSchema.optional(),
    appliesToMode: itemAppliesToModeInputSchema.optional(),
    assignmentScope: itemAssignmentScopeInputSchema.optional(),
    quantityLimitMode: itemQuantityLimitModeInputSchema.optional(),
    color: itemColorSchema.optional(),
    icon: itemIconSchema.optional(),
    quantityLimit: itemQuantityLimitSchema.optional(),
    eventDateIds: eventDateIdsSchema.optional(),
    guestlistIds: guestlistIdsSchema.optional(),
    perDateLimits: perDateLimitInputSchema.optional(),
    eventDateIndices: z.never().optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (!UPDATE_ITEM_FIELD_KEYS.some((key) => value[key] !== undefined)) {
      ctx.addIssue({
        code: "custom",
        message: "Provide at least one field to update",
      });
    }

    if (value.appliesToMode === undefined && value.eventDateIds !== undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["eventDateIds"],
        message: "appliesToMode is required when replacing event date scope",
      });
      return;
    }

    validateItemDateScope(value, ctx);
    validateItemsPathDateConflict(value, ctx);
    validateGuestlistIds(value, ctx);
    validateItemQuantityLimit(value, ctx);
    validateItemPerDateLimits(value, ctx);
  });

export type UpdateItemInput = z.infer<typeof updateItemInputSchema>;

export const reorderItemsInputSchema = z
  .object({
    itemIds: itemIdsSchema,
  })
  .strict()
  .superRefine((value, ctx) => {
    for (const index of duplicateIndexes(value.itemIds)) {
      ctx.addIssue({
        code: "custom",
        path: ["itemIds", index],
        message: "Item ids must be unique",
      });
    }
  });

export type ReorderItemsInput = z.infer<typeof reorderItemsInputSchema>;

function duplicateIndexes(values: readonly string[]): number[] {
  const seen = new Set<string>();
  const duplicates: number[] = [];
  for (let index = 0; index < values.length; index++) {
    const value = values[index];
    if (!value) continue;
    if (seen.has(value)) duplicates.push(index);
    seen.add(value);
  }
  return duplicates;
}

const validateItemDateScope = (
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

const validateGuestlistIds = (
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
 * (empty `eventDateIds` → `not_date_specific`, non-empty → `specific_dates`).
 * Event setup uses its own indices-based rules and is untouched.
 */
const validateItemsPathDateConflict = (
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
        "appliesToMode must match eventDateIds (empty → not_date_specific, non-empty → specific_dates)",
    });
  }
};

/**
 * Rejects `perDateLimits` when `quantityLimitMode` is supplied but is not
 * `per_date`. When `perDateLimits` is omitted, no constraint applies. Also
 * rejects duplicate `eventDateId` entries inside the array.
 */
const validateItemPerDateLimits = (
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
