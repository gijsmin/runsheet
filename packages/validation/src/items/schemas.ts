import { z } from "zod";
import {
  itemAppliesToModeInputSchema,
  itemAssignmentScopeInputSchema,
  itemCategoryInputSchema,
  itemQuantityLimitModeInputSchema,
} from "./enums";
import {
  eventDateIdsSchema,
  guestlistIdsSchema,
  itemColorSchema,
  itemDescriptionSchema,
  itemIconSchema,
  itemIdsSchema,
  itemNameSchema,
  itemQuantityLimitSchema,
  perDateLimitInputSchema,
} from "./primitives";
import {
  duplicateIndexes,
  validateGuestlistIds,
  validateItemDateScope,
  validateItemPerDateLimits,
  validateItemQuantityLimit,
  validateItemsPathDateConflict,
} from "./validation";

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
