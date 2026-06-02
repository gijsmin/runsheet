import { z } from "zod";
import {
  guestlistColorSchema,
  guestlistDescriptionSchema,
  guestlistNameSchema,
} from "../guestlists";
import {
  itemAppliesToModeInputSchema,
  itemAssignmentScopeInputSchema,
  itemCategoryInputSchema,
  itemColorSchema,
  itemDescriptionSchema,
  itemIconSchema,
  itemNameSchema,
  itemQuantityLimitModeInputSchema,
  itemQuantityLimitSchema,
  validateItemQuantityLimit,
} from "../items";
import {
  eventDateBoundarySchema,
  eventDateNameSchema,
  eventDescriptionSchema,
  eventLocationSchema,
  eventNameSchema,
  eventSlugSchema,
  eventTimezoneSchema,
} from "./primitives";

const indexArraySchema = z.array(z.number().int().min(0)).max(250);

const duplicateIndexes = (values: readonly number[]): number[] => {
  const seen = new Set<number>();
  const duplicates: number[] = [];
  for (let index = 0; index < values.length; index++) {
    const value = values[index];
    if (value === undefined) continue;
    if (seen.has(value)) duplicates.push(index);
    seen.add(value);
  }
  return duplicates;
};

export const createEventSetupDateInputSchema = z
  .object({
    startsAt: eventDateBoundarySchema,
    endsAt: eventDateBoundarySchema,
    name: eventDateNameSchema.optional(),
    isShowDay: z.boolean(),
  })
  .refine((value) => value.endsAt.getTime() > value.startsAt.getTime(), {
    message: "endsAt must be after startsAt",
    path: ["endsAt"],
  });

export type CreateEventSetupDateInput = z.infer<
  typeof createEventSetupDateInputSchema
>;

export const createEventSetupGuestlistInputSchema = z.object({
  name: guestlistNameSchema,
  description: guestlistDescriptionSchema.optional(),
  color: guestlistColorSchema.optional(),
});

export type CreateEventSetupGuestlistInput = z.infer<
  typeof createEventSetupGuestlistInputSchema
>;

export const createEventSetupItemInputSchema = z
  .object({
    name: itemNameSchema,
    description: itemDescriptionSchema.optional(),
    category: itemCategoryInputSchema,
    appliesToMode: itemAppliesToModeInputSchema,
    assignmentScope: itemAssignmentScopeInputSchema.optional(),
    quantityLimitMode: itemQuantityLimitModeInputSchema.optional(),
    quantityLimit: itemQuantityLimitSchema.optional(),
    color: itemColorSchema.optional(),
    icon: itemIconSchema.optional(),
    eventDateIndices: indexArraySchema.optional(),
    guestlistIndices: indexArraySchema.optional(),
  })
  .superRefine(validateItemQuantityLimit);

export type CreateEventSetupItemInput = z.infer<
  typeof createEventSetupItemInputSchema
>;

/** Input for `createEvent`: event basics plus the initial dates, guestlists, and optional items. */
export const createEventInputSchema = z
  .object({
    name: eventNameSchema,
    description: eventDescriptionSchema.optional(),
    location: eventLocationSchema.optional(),
    timezone: eventTimezoneSchema,
    slug: eventSlugSchema.optional(),
    dates: z.array(createEventSetupDateInputSchema).min(1),
    guestlists: z.array(createEventSetupGuestlistInputSchema).min(1),
    items: z.array(createEventSetupItemInputSchema).optional(),
  })
  .superRefine((value, ctx) => {
    if (!value.dates.some((date) => date.isShowDay)) {
      ctx.addIssue({
        code: "custom",
        path: ["dates"],
        message: "At least one date must be a show day",
      });
    }

    for (
      let itemIndex = 0;
      itemIndex < (value.items ?? []).length;
      itemIndex++
    ) {
      const item = value.items?.[itemIndex];
      if (!item) continue;

      const eventDateIndices = item.eventDateIndices ?? [];
      const guestlistIndices = item.guestlistIndices ?? [];

      for (const duplicateIndex of duplicateIndexes(eventDateIndices)) {
        ctx.addIssue({
          code: "custom",
          path: ["items", itemIndex, "eventDateIndices", duplicateIndex],
          message: "Event date indices must be unique",
        });
      }

      for (const [index, eventDateIndex] of eventDateIndices.entries()) {
        if (eventDateIndex >= value.dates.length) {
          ctx.addIssue({
            code: "custom",
            path: ["items", itemIndex, "eventDateIndices", index],
            message: "Event date index is out of range",
          });
        }
      }

      if (
        item.appliesToMode === "specific_dates" &&
        eventDateIndices.length === 0
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["items", itemIndex, "eventDateIndices"],
          message: "specific_dates requires at least one event date index",
        });
      }

      if (
        item.appliesToMode === "not_date_specific" &&
        eventDateIndices.length > 0
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["items", itemIndex, "eventDateIndices"],
          message: "not_date_specific items cannot include event date indices",
        });
      }

      for (const duplicateIndex of duplicateIndexes(guestlistIndices)) {
        ctx.addIssue({
          code: "custom",
          path: ["items", itemIndex, "guestlistIndices", duplicateIndex],
          message: "Guestlist indices must be unique",
        });
      }

      for (const [index, guestlistIndex] of guestlistIndices.entries()) {
        if (guestlistIndex >= value.guestlists.length) {
          ctx.addIssue({
            code: "custom",
            path: ["items", itemIndex, "guestlistIndices", index],
            message: "Guestlist index is out of range",
          });
        }
      }
    }
  });

export type CreateEventInput = z.infer<typeof createEventInputSchema>;
