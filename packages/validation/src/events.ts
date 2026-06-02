import { z } from "zod";
import {
  guestlistColorSchema,
  guestlistDescriptionSchema,
  guestlistNameSchema,
} from "./guestlists";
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
} from "./items";
import { idSchema } from "./primitives";

/** Cursor connection args for event lists. */
export const eventsConnectionArgsSchema = z
  .object({
    first: z.number().int().min(1).max(100).nullable().optional(),
    after: z.string().min(1).nullable().optional(),
  })
  .transform((value) => ({
    first: value.first ?? 25,
    after: value.after ?? null,
  }));

export type EventsConnectionArgs = z.infer<typeof eventsConnectionArgsSchema>;

/** Events connection filter input; status and scheduleState are mutually exclusive. */
export const eventsConnectionFilterSchema = z
  .object({
    status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).nullable().optional(),
    scheduleState: z
      .enum(["UPCOMING", "CURRENT", "PAST"])
      .nullable()
      .optional(),
    search: z.string().trim().max(120).nullable().optional(),
  })
  .nullable()
  .optional()
  .transform((value) => ({
    status: value?.status ?? undefined,
    scheduleState: value?.scheduleState ?? undefined,
    search: value?.search ? value.search : undefined,
  }))
  .refine((value) => !(value.status && value.scheduleState), {
    message: "At most one of status and scheduleState may be set",
  });

export type EventsConnectionFilter = z.infer<
  typeof eventsConnectionFilterSchema
>;

const EVENT_SLUG_MAX_LENGTH = 60;

/** Trimmed event display name, 1..120 characters. */
export const eventNameSchema = z.string().trim().min(1).max(120);

/** Optional explicit event slug; mirrors `workspaceSlugSchema` so a malformed slug is rejected as INVALID_INPUT at the boundary. */
export const eventSlugSchema = z
  .string()
  .trim()
  .min(1)
  .max(EVENT_SLUG_MAX_LENGTH)
  .regex(
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/,
    "slug must be lowercase, hyphen-separated, no leading or trailing hyphen",
  );

/** Trimmed event description; null = clear, undefined = leave unchanged. */
export const eventDescriptionSchema = z.string().trim().max(2000).nullable();

/** Trimmed event location; null = clear, undefined = leave unchanged. */
export const eventLocationSchema = z.string().trim().max(255).nullable();

/** Syntactic IANA timezone string; runtime support is verified by an API-side helper. */
export const eventTimezoneSchema = z.string().trim().min(1);

/** Trimmed event-date label; null = clear, undefined = leave unchanged. */
export const eventDateNameSchema = z.string().trim().max(80).nullable();

const eventDateBoundarySchema = z
  .union([z.string(), z.number(), z.date()])
  .pipe(z.coerce.date());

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

/** Input for `grantEventMembership`: workspace membership, role, and event ids. */
export const grantEventMembershipInputSchema = z.object({
  workspaceMembershipId: idSchema,
  roleId: idSchema,
  eventId: idSchema,
});

export type GrantEventMembershipInput = z.infer<
  typeof grantEventMembershipInputSchema
>;
