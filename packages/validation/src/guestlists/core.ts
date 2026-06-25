import { z } from "zod";

export const guestlistStatusValues = ["active", "archived"] as const;
export type GuestlistStatus = (typeof guestlistStatusValues)[number];

const GUESTLIST_SLUG_MAX_LENGTH = 60;
export const GUESTLIST_CODE_PREFIX_LENGTH = 3;

export const guestlistStatusInputSchema = z
  .enum(["ACTIVE", "ARCHIVED"])
  .transform(
    (value): GuestlistStatus => value.toLowerCase() as GuestlistStatus,
  );

export const guestlistNameSchema = z.string().trim().min(1).max(120);

export const guestlistSlugSchema = z
  .string()
  .trim()
  .min(1)
  .max(GUESTLIST_SLUG_MAX_LENGTH)
  .regex(
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/,
    "slug must be lowercase, hyphen-separated, no leading or trailing hyphen",
  );

export const guestlistCodePrefixSchema = z
  .string()
  .trim()
  .transform((value) => normalizeGuestlistCodePrefix(value))
  .pipe(
    z
      .string()
      .length(GUESTLIST_CODE_PREFIX_LENGTH, {
        message: `code prefix must be exactly ${GUESTLIST_CODE_PREFIX_LENGTH} characters`,
      })
      .regex(/^[A-Z0-9]{3}$/, "code prefix must contain A-Z and 0-9 only"),
  );

export const guestlistDescriptionSchema = z
  .string()
  .trim()
  .max(2000)
  .nullable();

export const guestlistColorSchema = z
  .string()
  .trim()
  .transform((value) => normalizeGuestlistColor(value))
  .pipe(
    z
      .string()
      .regex(/^#[A-F0-9]{6}$/, "color must be a #RGB or #RRGGBB hex color"),
  )
  .nullable();

const CREATE_GUESTLIST_FIELD_KEYS = [
  "name",
  "slug",
  "codePrefix",
  "description",
  "color",
  "briefingTemplateId",
] as const;

export const createGuestlistInputSchema = z
  .object({
    name: guestlistNameSchema,
    slug: guestlistSlugSchema.optional(),
    codePrefix: guestlistCodePrefixSchema.optional(),
    description: guestlistDescriptionSchema.optional(),
    color: guestlistColorSchema.optional(),
    briefingTemplateId: z.uuid().nullable().optional(),
  })
  .refine(
    (value) =>
      CREATE_GUESTLIST_FIELD_KEYS.some((key) => value[key] !== undefined),
    { message: "Provide at least one field" },
  );

export type CreateGuestlistInput = z.infer<typeof createGuestlistInputSchema>;

const UPDATE_GUESTLIST_FIELD_KEYS = [
  "name",
  "slug",
  "codePrefix",
  "description",
  "color",
  "briefingTemplateId",
] as const;

export const updateGuestlistInputSchema = z
  .object({
    name: guestlistNameSchema.optional(),
    slug: guestlistSlugSchema.optional(),
    codePrefix: guestlistCodePrefixSchema.optional(),
    description: guestlistDescriptionSchema.optional(),
    color: guestlistColorSchema.optional(),
    briefingTemplateId: z.uuid().nullable().optional(),
  })
  .refine(
    (value) =>
      UPDATE_GUESTLIST_FIELD_KEYS.some((key) => value[key] !== undefined),
    { message: "Provide at least one field to update" },
  );

export type UpdateGuestlistInput = z.infer<typeof updateGuestlistInputSchema>;

export const reorderGuestlistsInputSchema = z.object({
  guestlistIds: z.array(z.uuid()).min(1).max(250),
});

export type ReorderGuestlistsInput = z.infer<
  typeof reorderGuestlistsInputSchema
>;

/** Normalizes a guestlist code prefix to its canonical uppercase form. */
export const normalizeGuestlistCodePrefix = (value: string): string =>
  value.trim().toUpperCase();

/** Normalizes short or full hex guestlist colors to uppercase `#RRGGBB`. */
export const normalizeGuestlistColor = (value: string): string => {
  const trimmed = value.trim().toUpperCase();
  const short = /^#([A-F0-9])([A-F0-9])([A-F0-9])$/.exec(trimmed);
  if (short) {
    return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`;
  }
  return trimmed;
};

export const toAsciiKeyBase = (
  value: string,
  separator: "-" | "_",
  fallback: string,
  maxLength: number,
): string => {
  const pattern = separator === "-" ? /-+/g : /_+/g;
  const stripped = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, separator)
    .replace(pattern, separator)
    .replace(new RegExp(`^\\${separator}+|\\${separator}+$`, "g"), "");
  return (stripped || fallback).slice(0, maxLength);
};

/** Builds a URL-safe guestlist slug base from arbitrary text. */
export const toGuestlistSlugBase = (value: string): string =>
  toAsciiKeyBase(value, "-", "guestlist", GUESTLIST_SLUG_MAX_LENGTH);

/** Yields deterministic guestlist slug candidates with numeric suffixes. */
export function* guestlistSlugCandidates(
  value: string,
  maxAttempts = 5,
): Generator<string> {
  const base = toGuestlistSlugBase(value);
  yield base;
  for (let attempt = 2; attempt <= maxAttempts; attempt++) {
    const suffix = `-${attempt}`;
    yield `${base.slice(0, GUESTLIST_SLUG_MAX_LENGTH - suffix.length)}${suffix}`;
  }
}

/** Builds a fixed-length guestlist code prefix base from arbitrary text. */
export const toGuestlistCodePrefixBase = (value: string): string => {
  const normalized = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "");
  return (normalized || "GST")
    .slice(0, GUESTLIST_CODE_PREFIX_LENGTH)
    .padEnd(GUESTLIST_CODE_PREFIX_LENGTH, "X");
};
