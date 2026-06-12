import { z } from "zod";

const ATTENDEE_NAME_MAX_LENGTH = 120;
const ATTENDEE_EVENT_DATE_IDS_MAX_LENGTH = 100;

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

/**
 * Selected event date ids for an attendee. Shape-only validation here (UUID,
 * bounded length); event-membership and the per-event-count rule are enforced in
 * the resolver via `resolveAttendeeEventDateIds`. Order is not significant.
 */
export const attendeeEventDateIdsSchema = z
  .array(z.uuid())
  .max(ATTENDEE_EVENT_DATE_IDS_MAX_LENGTH);
