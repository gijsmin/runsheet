import { z } from "zod";

const REMARK_BODY_MAX_LENGTH = 4000;

/** Note body: trimmed, 1..4000 chars. */
export const attendeeRemarkBodySchema = z
  .string()
  .trim()
  .min(1)
  .max(REMARK_BODY_MAX_LENGTH);

/** Input for `createAttendeeRemark`. */
export const createAttendeeRemarkInputSchema = z
  .object({ body: attendeeRemarkBodySchema })
  .strict();

export type CreateAttendeeRemarkInput = z.infer<
  typeof createAttendeeRemarkInputSchema
>;

/** Input for `updateAttendeeRemark`. */
export const updateAttendeeRemarkInputSchema = z
  .object({ body: attendeeRemarkBodySchema })
  .strict();

export type UpdateAttendeeRemarkInput = z.infer<
  typeof updateAttendeeRemarkInputSchema
>;
