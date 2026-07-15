import { z } from "zod";
import { clientOperationIdSchema } from "./schemas";

const REMARK_BODY_MAX_LENGTH = 4000;

/** Note body: trimmed, 1..4000 chars. */
export const attendeeRemarkBodySchema = z
  .string()
  .trim()
  .min(1)
  .max(REMARK_BODY_MAX_LENGTH);

/**
 * Input for `createAttendeeRemark`. `clientOperationId` makes offline replays
 * duplicate-free — creating a remark is the one remark write that is not
 * naturally idempotent.
 */
export const createAttendeeRemarkInputSchema = z
  .object({
    body: attendeeRemarkBodySchema,
    clientOperationId: clientOperationIdSchema.optional(),
  })
  .strict();

export type CreateAttendeeRemarkInput = z.infer<
  typeof createAttendeeRemarkInputSchema
>;

/** Input for `updateAttendeeRemark`, including optional replay protection. */
export const updateAttendeeRemarkInputSchema = z
  .object({
    body: attendeeRemarkBodySchema,
    clientOperationId: clientOperationIdSchema.optional(),
  })
  .strict();

export type UpdateAttendeeRemarkInput = z.infer<
  typeof updateAttendeeRemarkInputSchema
>;
