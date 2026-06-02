import { z } from "zod";

const ATTENDEE_NAME_MAX_LENGTH = 120;

/** Trimmed, lowercased email; format-validated. Used wherever attendee email is present. */
export const attendeeEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email());

/** Required attendee name: trimmed, 1..120 chars. */
export const attendeeNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(ATTENDEE_NAME_MAX_LENGTH);
