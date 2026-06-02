import { z } from "zod";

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

export const eventDateBoundarySchema = z
  .union([z.string(), z.number(), z.date()])
  .pipe(z.coerce.date());
