import {
  mergeTemplateStyleConfiguration,
  type PaddingDensity,
} from "@runsheet/validation";
import type { CSSProperties } from "react";

/**
 * Maps a (possibly untrusted) template style configuration to the `--tpl-*` CSS
 * custom properties the editor canvas consumes. Input is sanitized field-by-field
 * through the shared Zod style schema first, so only known, validated values reach
 * the DOM — arbitrary JSON is never spread into inline styles. The canvas page
 * root sets these variables; the content card and block node-views read them via
 * `var(--tpl-*)`, so changing a value updates the editor immediately.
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
    "--tpl-content-width": `${s.contentWidth}px`,
    "--tpl-card-radius": `${s.cardRadius}px`,
  } as CSSProperties;
};

/** Padding applied to the content card per the chosen density. */
const PADDING_CLASS: Record<PaddingDensity, string> = {
  compact: "px-5 py-5",
  comfortable: "px-8 py-8",
  spacious: "px-10 py-12",
};

/** Resolves the content-card padding class for a density (defaults comfortable). */
export const getTemplatePaddingClass = (
  density: PaddingDensity | undefined,
): string => PADDING_CLASS[density ?? "comfortable"];
