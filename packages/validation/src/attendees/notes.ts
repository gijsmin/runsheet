import { z } from "zod";

const NOTE_BODY_MAX_LENGTH = 4000;

/** Note body: trimmed, 1..4000 chars. */
export const attendeeNoteBodySchema = z
  .string()
  .trim()
  .min(1)
  .max(NOTE_BODY_MAX_LENGTH);

/** Input for `addAttendeeNote`. */
export const addAttendeeNoteInputSchema = z
  .object({ body: attendeeNoteBodySchema })
  .strict();

export type AddAttendeeNoteInput = z.infer<typeof addAttendeeNoteInputSchema>;

/** Input for `updateAttendeeNote`. */
export const updateAttendeeNoteInputSchema = z
  .object({ body: attendeeNoteBodySchema })
  .strict();

export type UpdateAttendeeNoteInput = z.infer<
  typeof updateAttendeeNoteInputSchema
>;
