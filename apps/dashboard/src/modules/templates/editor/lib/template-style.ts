import { mergeTemplateStyleConfiguration } from "@runsheet/validation";
import type { CSSProperties } from "react";

/**
 * Maps a (possibly untrusted) template style configuration to the `--tpl-*` CSS
 * custom properties the editor canvas consumes. Input is sanitized field-by-field
 * through the shared Zod style schema first, so only known, validated values reach
 * the DOM — arbitrary JSON is never spread into inline styles. The canvas page
 * root sets these variables; the content card and block node-views read them via
 * `var(--tpl-*)`, so changing a value updates the editor immediately.
 *
 * Only `pageBackground` is user-editable; the canvas passes the remaining fields
 * from `DEFAULT_TEMPLATE_STYLE`, so deprecated stored values never affect the
 * editor visually (they are still preserved in persisted documents).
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
 * Fixed, balanced content-card padding — equal on every axis, responsive. Replaces
 * the former per-density padding; `paddingDensity` (and `contentWidth`/`cardRadius`)
 * remain in the schema for backward compatibility but are no longer read for the
 * desktop canvas layout.
 */
export const CONTENT_PADDING = "p-6 md:p-8";
