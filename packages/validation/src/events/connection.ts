import { z } from "zod";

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
