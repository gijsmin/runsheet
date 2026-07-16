import { z } from "zod";
import { clientOperationIdSchema } from "./schemas";

/**
 * Input for `checkInAttendee`. `eventDateId` is optional; when present it must be
 * an event date of the SAME event as the attendee (the same-event boundary is
 * enforced in the resolver — the FK alone cannot express it).
 */
export const checkInAttendeeInputSchema = z
  .object({
    eventDateId: z.uuid().optional(),
    clientOperationId: clientOperationIdSchema.optional(),
  })
  .strict();

export type CheckInAttendeeInput = z.infer<typeof checkInAttendeeInputSchema>;
