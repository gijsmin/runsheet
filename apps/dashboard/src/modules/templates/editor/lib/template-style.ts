import {
  type ContentSpacing,
  contentSpacingValues,
  mergeTemplateStyleConfiguration,
  type PaddingDensity,
  paddingDensityValues,
} from "@runsheet/validation";
import type { CSSProperties } from "react";

/**
 * Maps a (possibly untrusted) template style configuration to the `--tpl-*` CSS
 * custom properties the editor canvas consumes. Input is sanitized field-by-field
 * through the shared Zod style schema first, so only known, validated values reach
 * the DOM — arbitrary JSON is never spread into inline styles. The canvas page
 * root sets these variables; the content card and block node-views read them via
 * `var(--tpl-*)`, so changing a value updates the editor immediately.
 *
 * The styles panel exposes the page background, the colour fields, the card
 * radius (`--tpl-card-radius`), and the padding density (a class, see
 * `getTemplatePaddingClass`). `contentWidth` and `contentBackground` are not
 * user-editable yet and stay at their defaults — they remain in the schema and
 * are preserved in persisted documents.
 */
export const getTemplateStyleVars = (style: unknown): CSSProperties => {
  const s = mergeTemplateStyleConfiguration(style);
  return {
    "--tpl-page-bg": s.pageBackground,
    "--tpl-content-bg": s.contentBackground,
    "--tpl-accent": s.accentColor,
    "--tpl-accent-soft": `color-mix(in srgb, ${s.accentColor} 14%, transparent)`,
    "--tpl-text": s.textColor,
    "--tpl-muted": s.mutedTextColor,
    "--tpl-border": s.borderColor,
    // Neutral editor-chrome tokens (variable pills, conditional wrapper): a light
    // grey derived from the text color so they read consistently on the content
    // card regardless of the surrounding app theme — never the template accent.
    "--tpl-token-bg": `color-mix(in srgb, ${s.textColor} 8%, transparent)`,
    "--tpl-token-border": `color-mix(in srgb, ${s.textColor} 16%, transparent)`,
    "--tpl-content-width": `${s.contentWidth}px`,
    "--tpl-card-radius": `${s.cardRadius}px`,
  } as CSSProperties;
};

/**
 * Discrete card-corner radius steps (px) surfaced by the styles panel as the
 * semantic "Corners" slider (Square · Soft · Rounded · Pill). The numeric values
 * are an internal detail — the UI shows step labels only, never pixels — and are
 * written back to the `cardRadius` schema field unchanged.
 */
export const CARD_RADIUS_STEPS = [0, 8, 16, 24] as const;

/**
 * Maps an arbitrary stored `cardRadius` to the nearest slider step (ties round
 * up). Tolerant on read so legacy values (e.g. the historical default of 12)
 * still land on a step; the canonical step value is only persisted once the user
 * moves the slider.
 */
export const cardRadiusToStepIndex = (value: number): number => {
  let bestIndex = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  CARD_RADIUS_STEPS.forEach((step, index) => {
    const distance = Math.abs(step - value);
    if (distance <= bestDistance) {
      bestDistance = distance;
      bestIndex = index;
    }
  });
  return bestIndex;
};

/** Canonical `cardRadius` (px) for a slider step index, clamped to range. */
export const stepIndexToCardRadius = (index: number): number => {
  const clamped = Math.min(Math.max(index, 0), CARD_RADIUS_STEPS.length - 1);
  return CARD_RADIUS_STEPS[clamped] ?? 0;
};

/**
 * Ordered padding-density steps surfaced as the semantic "Padding" slider
 * (Compact · Comfortable · Roomy). Reuses the schema enum order so the slider
 * index maps straight onto the stored `paddingDensity` value.
 */
export const PADDING_DENSITY_STEPS = paddingDensityValues;

/** Slider index for a stored `paddingDensity` (defaults to Comfortable). */
export const paddingDensityToStepIndex = (
  density: PaddingDensity | undefined,
): number => {
  const index = PADDING_DENSITY_STEPS.indexOf(density ?? "comfortable");
  return index === -1 ? PADDING_DENSITY_STEPS.indexOf("comfortable") : index;
};

/** Canonical `paddingDensity` for a slider step index, clamped to range. */
export const stepIndexToPaddingDensity = (index: number): PaddingDensity => {
  const clamped = Math.min(
    Math.max(index, 0),
    PADDING_DENSITY_STEPS.length - 1,
  );
  return PADDING_DENSITY_STEPS[clamped] ?? "comfortable";
};

/**
 * Balanced (equal-axis), responsive content-card padding per density step. Each
 * step publishes the active padding as the `--tpl-pad` CSS variable and applies
 * it on every side (`p-[var(--tpl-pad)]`), never per-axis `px-/py-`. Exposing the
 * value as a variable lets edge-to-edge ("bleed") images escape the padding with
 * `-m-[var(--tpl-pad)]` and stay flush at any density (see
 * {@link ../components/node-views/image-block-style.getImageBleedWrapperClass}).
 * Comfortable preserves the historical fixed padding (1.5rem / 2rem).
 */
const PADDING_DENSITY_CLASS: Record<PaddingDensity, string> = {
  compact: "[--tpl-pad:1rem] md:[--tpl-pad:1.5rem] p-[var(--tpl-pad)]",
  comfortable: "[--tpl-pad:1.5rem] md:[--tpl-pad:2rem] p-[var(--tpl-pad)]",
  spacious: "[--tpl-pad:2rem] md:[--tpl-pad:3rem] p-[var(--tpl-pad)]",
};

/** Resolves the content-card padding class for a (possibly untrusted) style. */
export const getTemplatePaddingClass = (style: unknown): string => {
  const s = mergeTemplateStyleConfiguration(style);
  return PADDING_DENSITY_CLASS[s.paddingDensity ?? "comfortable"];
};

/**
 * Ordered content-spacing steps surfaced as the semantic "Spacing" slider
 * (Tight · Normal · Relaxed) — the vertical rhythm between blocks (paragraphs,
 * headings, lists). Reuses the schema enum order so the slider index maps
 * straight onto the stored `contentSpacing` value.
 */
export const CONTENT_SPACING_STEPS = contentSpacingValues;

/** Slider index for a stored `contentSpacing` (defaults to Normal). */
export const contentSpacingToStepIndex = (
  spacing: ContentSpacing | undefined,
): number => {
  const index = CONTENT_SPACING_STEPS.indexOf(spacing ?? "normal");
  return index === -1 ? CONTENT_SPACING_STEPS.indexOf("normal") : index;
};

/** Canonical `contentSpacing` for a slider step index, clamped to range. */
export const stepIndexToContentSpacing = (index: number): ContentSpacing => {
  const clamped = Math.min(
    Math.max(index, 0),
    CONTENT_SPACING_STEPS.length - 1,
  );
  return CONTENT_SPACING_STEPS[clamped] ?? "normal";
};

/**
 * Vertical block rhythm (margins between paragraphs / headings / lists) per
 * spacing step. "Normal" reproduces the editor's historical fixed rhythm, so
 * existing documents render unchanged. Applied to the editor content wrapper;
 * the non-rhythm typography (sizes, weights, list markers) stays in the canvas
 * content class.
 */
const CONTENT_SPACING_CLASS: Record<ContentSpacing, string> = {
  tight:
    "[&_p]:my-1 [&_h2]:mt-2 [&_h2]:mb-1 [&_h3]:mt-2 [&_h3]:mb-1 [&_ul]:my-1 [&_ol]:my-1",
  snug: "[&_p]:my-1.5 [&_h2]:mt-3 [&_h2]:mb-1.5 [&_h3]:mt-2.5 [&_h3]:mb-1 [&_ul]:my-1.5 [&_ol]:my-1.5",
  normal:
    "[&_p]:my-2 [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:mt-3 [&_h3]:mb-1.5 [&_ul]:my-2 [&_ol]:my-2",
  relaxed:
    "[&_p]:my-3 [&_h2]:mt-5 [&_h2]:mb-2.5 [&_h3]:mt-4 [&_h3]:mb-2 [&_ul]:my-3 [&_ol]:my-3",
  airy: "[&_p]:my-4 [&_h2]:mt-6 [&_h2]:mb-3 [&_h3]:mt-5 [&_h3]:mb-2.5 [&_ul]:my-4 [&_ol]:my-4",
};

/** Resolves the content block-rhythm class for a (possibly untrusted) style. */
export const getTemplateContentSpacingClass = (style: unknown): string => {
  const s = mergeTemplateStyleConfiguration(style);
  return CONTENT_SPACING_CLASS[s.contentSpacing ?? "normal"];
};
