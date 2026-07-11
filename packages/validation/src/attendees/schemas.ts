import { z } from "zod";
import { attendeeCustomFieldValuesSchema } from "./custom-field-values";
import {
  attendeeEmailSchema,
  attendeeEventDateIdsSchema,
  attendeeNameSchema,
} from "./primitives";

/**
 * Replay-safe client dedupe key (mutation receipts): a client-generated UUID a
 * retried request resends unchanged, so the server applies the operation once.
 */
export const clientOperationIdSchema = z.uuid();

/** Input for `createAttendee`. Source is always `internal` (never client-supplied). */
export const createAttendeeInputSchema = z
  .object({
    guestlistId: z.uuid(),
    name: attendeeNameSchema,
    email: attendeeEmailSchema.optional(),
    eventDateIds: attendeeEventDateIdsSchema.optional(),
    customFieldValues: attendeeCustomFieldValuesSchema.default([]),
    clientOperationId: clientOperationIdSchema.optional(),
  })
  .strict();

export type CreateAttendeeInput = z.infer<typeof createAttendeeInputSchema>;

const UPDATE_ATTENDEE_FIELD_KEYS = [
  "name",
  "email",
  "guestlistId",
  "eventDateIds",
  "customFieldValues",
] as const;

/**
 * Patch-style input for `updateAttendee`: omitted fields are left unchanged, at
 * least one field is required, and `email` is cleared with an explicit `null`.
 * `changeAttendeeGuestlist` has its own mutation, but a guestlist change is also
 * accepted here for the combined edit path. `eventDateIds` replaces the
 * attendee's selected dates when present (an explicit `[]` is an intentional
 * clear, resolved by `resolveAttendeeEventDateIds`).
 */
export const updateAttendeeInputSchema = z
  .object({
    name: attendeeNameSchema.optional(),
    email: attendeeEmailSchema.nullable().optional(),
    guestlistId: z.uuid().optional(),
    eventDateIds: attendeeEventDateIdsSchema.optional(),
    customFieldValues: attendeeCustomFieldValuesSchema.optional(),
    clientOperationId: clientOperationIdSchema.optional(),
    // Optimistic concurrency: when present, the attendee's current `version`
    // must equal it or the update is rejected with CONFLICT.
    expectedVersion: z.number().int().positive().optional(),
  })
  .strict()
  .refine(
    (value) =>
      UPDATE_ATTENDEE_FIELD_KEYS.some((key) => value[key] !== undefined),
    { message: "Provide at least one field to update" },
  );

export type UpdateAttendeeInput = z.infer<typeof updateAttendeeInputSchema>;
