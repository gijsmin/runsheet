import {
  type BlockSpacing,
  mergeTemplateStyleConfiguration,
} from "@runsheet/validation";
import type { CSSProperties } from "react";

/**
 * Maps a (possibly untrusted) template style configuration to the `--tpl-*` CSS
 * custom properties the editor canvas consumes. Input is sanitized field-by-field
 * through the shared Zod style schema first, so only known, validated values reach
 * the DOM — arbitrary JSON is never spread into inline styles. The canvas page
 * root sets these variables; the content surface reads them via `var(--tpl-*)`,
 * so changing a value updates the preview immediately.
 *
 * The styles panel exposes the page background, colour fields, card radius, and
 * block spacing. `contentWidth` stays fixed at its default — it remains in the
 * schema and is preserved in persisted documents.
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
    "--tpl-block-gap": `${blockSpacingToGap(s.blockSpacing)}px`,
  } as CSSProperties;
};

export const CARD_RADIUS_OPTIONS = [
  { value: "none", radius: 0 },
  { value: "soft", radius: 8 },
  { value: "round", radius: 16 },
  { value: "pill", radius: 24 },
] as const;

export type CardRadiusOption = (typeof CARD_RADIUS_OPTIONS)[number]["value"];

export const CARD_RADIUS_STEPS = CARD_RADIUS_OPTIONS.map(
  (option) => option.radius,
);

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

export const cardRadiusToOption = (value: number): CardRadiusOption =>
  CARD_RADIUS_OPTIONS[cardRadiusToStepIndex(value)]?.value ?? "none";

export const cardRadiusOptionToValue = (value: CardRadiusOption): number =>
  CARD_RADIUS_OPTIONS.find((option) => option.value === value)?.radius ?? 0;

export const BLOCK_SPACING_OPTIONS = [
  { value: "compact", gap: 16 },
  { value: "regular", gap: 24 },
  { value: "spacious", gap: 36 },
] as const satisfies readonly { value: BlockSpacing; gap: number }[];

export const blockSpacingToGap = (value: BlockSpacing): number =>
  BLOCK_SPACING_OPTIONS.find((option) => option.value === value)?.gap ?? 24;
