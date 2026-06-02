import { z } from "zod";

/**
 * IANA timezone field: trimmed; max 64 chars after trim; whitespace-only
 * and empty string coerce to `null`. The resolver additionally validates
 * the value against `Intl.DateTimeFormat` to reject unknown IANA names.
 */
export const trimmedNullableTimezoneSchema = z
  .string()
  .trim()
  .max(64)
  .transform((value) => (value.length === 0 ? null : value))
  .nullable();

export const outwardActionTokenSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-]{24}$/);
