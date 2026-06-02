import { z } from "zod";
import {
  eventDateBoundarySchema,
  eventDateNameSchema,
  eventDescriptionSchema,
  eventLocationSchema,
  eventNameSchema,
  eventSlugSchema,
  eventTimezoneSchema,
} from "./primitives";

/** Input for `updateEvent`: at least one mutable field must be supplied. */
export const updateEventInputSchema = z
  .object({
    name: eventNameSchema.optional(),
    description: eventDescriptionSchema.optional(),
    location: eventLocationSchema.optional(),
    timezone: eventTimezoneSchema.optional(),
    slug: eventSlugSchema.optional(),
  })
  .refine((value) => Object.values(value).some((v) => v !== undefined), {
    message: "Provide at least one field to update",
  });

export type UpdateEventInput = z.infer<typeof updateEventInputSchema>;

/** Input for `createEventDate`: required half-open `[startsAt, endsAt)` window, optional label/show-day flag. */
export const createEventDateInputSchema = z
  .object({
    startsAt: eventDateBoundarySchema,
    endsAt: eventDateBoundarySchema,
    name: eventDateNameSchema.optional(),
    isShowDay: z.boolean().optional(),
  })
  .refine((value) => value.endsAt.getTime() > value.startsAt.getTime(), {
    message: "endsAt must be after startsAt",
    path: ["endsAt"],
  });

export type CreateEventDateInput = z.infer<typeof createEventDateInputSchema>;

/**
 * Input for `updateEventDate`: at least one field must be supplied; window
 * validity is enforced resolver-side because either boundary may be omitted.
 */
export const updateEventDateInputSchema = z
  .object({
    startsAt: eventDateBoundarySchema.optional(),
    endsAt: eventDateBoundarySchema.optional(),
    name: eventDateNameSchema.optional(),
    isShowDay: z.boolean().optional(),
  })
  .refine((value) => Object.values(value).some((v) => v !== undefined), {
    message: "Provide at least one field to update",
  });

export type UpdateEventDateInput = z.infer<typeof updateEventDateInputSchema>;
