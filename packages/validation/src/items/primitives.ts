import { z } from "zod";

const EVENT_DATE_IDS_MAX_LENGTH = 250;
const GUESTLIST_IDS_MAX_LENGTH = 250;
const ITEM_IDS_MAX_LENGTH = 250;
const PER_DATE_LIMITS_MAX_LENGTH = 250;

export const itemNameSchema = z.string().trim().min(1).max(80);

const trimmedNullableString = (maxLength: number) =>
  z
    .string()
    .trim()
    .transform((value) => (value.length === 0 ? null : value))
    .pipe(z.string().max(maxLength).nullable())
    .nullable();

export const itemDescriptionSchema = trimmedNullableString(500);

/**
 * Normalizes short or full hex item colors to uppercase `#RRGGBB`; blank input
 * clears the color.
 */
export const normalizeItemColor = (value: string): string | null => {
  const trimmed = value.trim().toUpperCase();
  if (trimmed.length === 0) return null;

  const short = /^#([A-F0-9])([A-F0-9])([A-F0-9])$/.exec(trimmed);
  if (short) {
    return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`;
  }

  return trimmed;
};

export const itemColorSchema = z
  .string()
  .trim()
  .transform((value) => normalizeItemColor(value))
  .pipe(
    z
      .string()
      .regex(/^#[A-F0-9]{6}$/, "color must be a #RGB or #RRGGBB hex color")
      .nullable(),
  )
  .nullable();

export const itemIconSchema = trimmedNullableString(40).pipe(
  z
    .string()
    .regex(/^[a-z][a-z0-9-]{0,39}$/, "icon must be a supported icon key")
    .nullable(),
);

export const itemQuantityLimitSchema = z
  .number()
  .finite()
  .int()
  .min(1)
  .nullable();

export const eventDateIdsSchema = z
  .array(z.uuid())
  .max(EVENT_DATE_IDS_MAX_LENGTH);

export const guestlistIdsSchema = z
  .array(z.uuid())
  .max(GUESTLIST_IDS_MAX_LENGTH);

export const itemIdsSchema = z.array(z.uuid()).min(1).max(ITEM_IDS_MAX_LENGTH);

export const perDateLimitInputSchema = z
  .array(
    z.object({
      eventDateId: z.uuid(),
      limit: z.number().finite().int().positive(),
    }),
  )
  .max(PER_DATE_LIMITS_MAX_LENGTH);

export type PerDateLimitInput = z.infer<typeof perDateLimitInputSchema>[number];
