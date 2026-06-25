import { z } from "zod";

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, "color must be a #RRGGBB hex color");

export const paddingDensityValues = [
  "compact",
  "comfortable",
  "spacious",
] as const;
export type PaddingDensity = (typeof paddingDensityValues)[number];

export const contentSpacingValues = [
  "tight",
  "snug",
  "normal",
  "relaxed",
  "airy",
] as const;
export type ContentSpacing = (typeof contentSpacingValues)[number];

/**
 * Simple, product-facing global style configuration. Stored in the loose
 * `style_configuration` JSON column. The dashboard editor previews these values
 * live on the canvas (page/content surfaces, accents, borders, width, radius);
 * final runtime rendering of pages and emails is a separate, deferred concern.
 */
export const templateStyleConfigurationSchema = z
  .object({
    version: z.literal(1),
    pageBackground: hexColorSchema,
    contentBackground: hexColorSchema,
    accentColor: hexColorSchema,
    textColor: hexColorSchema,
    mutedTextColor: hexColorSchema,
    borderColor: hexColorSchema,
    contentWidth: z.number().int().min(320).max(1200),
    cardRadius: z.number().int().min(0).max(48),
    paddingDensity: z.enum(paddingDensityValues).optional(),
    contentSpacing: z.enum(contentSpacingValues).optional(),
  })
  .strict();

export type TemplateStyleConfiguration = z.infer<
  typeof templateStyleConfigurationSchema
>;

/** Neutral default style used when a template has no stored configuration. */
export const DEFAULT_TEMPLATE_STYLE: TemplateStyleConfiguration = {
  version: 1,
  pageBackground: "#F4F3EF",
  contentBackground: "#FFFFFF",
  accentColor: "#1E5C7E",
  textColor: "#1F2933",
  mutedTextColor: "#6B7280",
  borderColor: "#E5E7EB",
  contentWidth: 720,
  cardRadius: 12,
  paddingDensity: "comfortable",
  contentSpacing: "normal",
};

/**
 * Parses a stored style value, filling defaults for any missing/invalid input.
 * Unknown keys are rejected (strict); malformed input falls back to defaults.
 */
export const parseTemplateStyleConfiguration = (
  value: unknown,
): TemplateStyleConfiguration => {
  if (value === null || value === undefined) return DEFAULT_TEMPLATE_STYLE;
  const result = templateStyleConfigurationSchema.safeParse(value);
  return result.success ? result.data : DEFAULT_TEMPLATE_STYLE;
};

/**
 * Lenient, per-field sanitize used by the live editor preview. Unlike
 * `parseTemplateStyleConfiguration` (all-or-nothing), this overlays each
 * individually valid field onto the defaults and silently drops invalid or
 * unknown keys — so a single bad value never collapses the whole configuration
 * back to defaults. Never spreads arbitrary JSON: only known, validated fields
 * survive, then the result is re-validated against the strict schema.
 */
export const mergeTemplateStyleConfiguration = (
  value: unknown,
): TemplateStyleConfiguration => {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return { ...DEFAULT_TEMPLATE_STYLE };
  }
  const input = value as Record<string, unknown>;
  const shape = templateStyleConfigurationSchema.shape as Record<
    string,
    z.ZodTypeAny
  >;
  const merged: Record<string, unknown> = { ...DEFAULT_TEMPLATE_STYLE };
  for (const key of Object.keys(shape)) {
    if (!(key in input)) continue;
    const result = shape[key]?.safeParse(input[key]);
    if (result?.success) merged[key] = result.data;
  }
  const parsed = templateStyleConfigurationSchema.safeParse(merged);
  return parsed.success ? parsed.data : { ...DEFAULT_TEMPLATE_STYLE };
};
