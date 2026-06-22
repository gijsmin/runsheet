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

/**
 * Simple, product-facing global style configuration. Stored in the loose
 * `style_configuration` JSON column. It has no in-editor visual effect; it is
 * applied only by the future rendering surface.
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
